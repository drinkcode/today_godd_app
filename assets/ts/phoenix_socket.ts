// Phoenix Socket Connection Manager
// Phoenix 라이브러리는 CDN에서 전역으로 로드됨
declare const Phoenix: any;

interface SocketCallbacks {
    onTaskCreated?: (payload: any) => void;
    onTaskUpdated?: (payload: any) => void;
    onTaskDeleted?: (payload: any) => void;
    onTasksReordered?: (payload: any) => void;
}

/**
 * Phoenix Socket Manager 팩토리 함수
 * @description 클로저를 이용하여 상태를 캡슐화하고 this 없이 웹소켓 연결 관리 기능 제공
 */
const createPhoenixSocketManager = () => {
    /* ===== 상태 (클로저로 캡슐화) ===== */

    let socket: any | null = null;
    let channel: any | null = null;
    let projectId: string | null = null;
    let callbacks: SocketCallbacks = {};
    let isConnecting: boolean = false;
    let hasJoinedBefore: boolean = false;

    /* ===== Private 함수들 ===== */

    /**
     * Setup channel event listeners
     */
    const setupChannelListeners = (): void => {
        if (!channel) return;

        // Task events
        channel.on("task:created", (payload) => {
            console.log("[PhoenixSocket] Received task:created", payload);
            if (callbacks.onTaskCreated) {
                callbacks.onTaskCreated(payload);
            }
        });

        channel.on("task:updated", (payload) => {
            console.log("[PhoenixSocket] Received task:updated", payload);
            if (callbacks.onTaskUpdated) {
                callbacks.onTaskUpdated(payload);
            }
        });

        channel.on("task:deleted", (payload) => {
            console.log("[PhoenixSocket] Received task:deleted", payload);
            if (callbacks.onTaskDeleted) {
                callbacks.onTaskDeleted(payload);
            }
        });

        channel.on("tasks:reordered", (payload) => {
            console.log("[PhoenixSocket] Received tasks:reordered", payload);
            if (callbacks.onTasksReordered) {
                callbacks.onTasksReordered(payload);
            }
        });

        // 디버깅용 sync:pong 리스너
        channel.on("sync:pong", (payload) => {
            console.log("[PhoenixSocket] sync:pong received!", payload);
        });
    };

    /* ===== 초기화 ===== */

    console.log("[PhoenixSocket] Manager initialized");

    /* ===== Public API (반환할 메서드들) ===== */

    return {
        /**
         * Initialize socket connection
         */
        connect: (): void => {
            if (socket && socket.isConnected()) {
                console.log("[PhoenixSocket] Already connected");
                return;
            }

            if (isConnecting) {
                console.log("[PhoenixSocket] Connection already in progress");
                return;
            }

            isConnecting = true;

            // Get the current host from window location or use default
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const host = window.location.host || 'localhost:4000';
            const socketUrl = `${protocol}//${host}/socket`;

            console.log("[PhoenixSocket] Connecting to:", socketUrl);

            // Create socket with params
            socket = new (window as any).Phoenix.Socket(socketUrl, {
                params: {
                    token: window.localStorage.getItem('userToken') || null
                },
                reconnectAfterMs: (tries) => {
                    // Exponential backoff: 1s, 2s, 4s, 8s, max 10s
                    return Math.min(1000 * Math.pow(2, tries - 1), 10000);
                },
                heartbeatIntervalMs: 30000,
                logger: (kind, msg, data) => {
                    console.log(`[Phoenix ${kind}]`, msg, data);
                }
            });

            // Connect the socket
            socket.connect();

            // Socket event handlers
            socket.onOpen(() => {
                console.log("[PhoenixSocket] Connection established");
                isConnecting = false;
            });

            socket.onClose(() => {
                console.log("[PhoenixSocket] Connection closed");
                isConnecting = false;
            });

            socket.onError((error) => {
                console.error("[PhoenixSocket] Connection error:", error);
                isConnecting = false;
            });
        },

        /**
         * Join a project channel
         */
        joinProject: (pId: string, cb?: SocketCallbacks, password?: string, token?: string): Promise<void> => {
            return new Promise((resolve, reject) => {
                if (!socket) {
                    reject(new Error("Socket not connected"));
                    return;
                }

                // Leave previous channel if exists
                if (channel) {
                    phoenixSocketInstance.leaveChannel();
                }

                projectId = pId;
                callbacks = cb || {};

                console.log(`[PhoenixSocket] Joining project channel: project:${pId}`);
                console.log(`[PhoenixSocket] Password for join:`, password ? '***' : '(empty)');

                // Create and join channel
                // 비밀번호/토큰이 있으면 payload에 포함
                const payload: Record<string, string> = {};
                if (password) payload.password = password;
                if (token) payload.token = token;
                console.log(`[PhoenixSocket] Join payload keys:`, Object.keys(payload));
                channel = socket.channel(`project:${pId}`, payload);

                // Set up event listeners
                setupChannelListeners();

                // Join the channel
                channel.join()
                    .receive("ok", (resp) => {
                        console.log("[PhoenixSocket] Joined project channel successfully", resp);
                        // 재접속 시에만 놓친 변경사항 동기화 (첫 접속은 제외)
                        if (hasJoinedBefore && callbacks.onTasksReordered) {
                            console.log("[PhoenixSocket] Rejoin detected, reloading data");
                            callbacks.onTasksReordered({ reason: "rejoin" });
                        }
                        hasJoinedBefore = true;
                        resolve();
                    })
                    .receive("error", (resp) => {
                        console.log("Unable to join", resp);

                        // unauthorized 에러인 경우 채널을 떠나서 재시도 루프를 중단함
                        if (resp && (resp.reason === 'unauthorized' || resp.reason === 'not_found')) {
                            console.log('[PhoenixSocket] Unauthorized or Not Found. Leaving channel to stop retries.');
                            channel.leave();
                            channel = null; // 채널 참조 제거
                        }

                        reject(new Error(resp.reason || "Join failed"));
                    })
                    .receive("timeout", () => {
                        console.error("[PhoenixSocket] Timeout joining project channel");
                        reject(new Error("Timeout joining channel"));
                    });
            });
        },

        /**
         * Send an event to the channel
         */
        push: (event: string, payload: any): Promise<any> => {
            return new Promise((resolve, reject) => {
                if (!channel) {
                    reject(new Error("Not connected to any channel"));
                    return;
                }

                console.log(`[PhoenixSocket] Pushing event: ${event}`, payload);

                channel.push(event, payload)
                    .receive("ok", (resp) => {
                        console.log(`[PhoenixSocket] Event ${event} acknowledged`, resp);
                        resolve(resp);
                    })
                    .receive("error", (resp) => {
                        console.error(`[PhoenixSocket] Event ${event} failed`, resp);
                        reject(new Error(resp.reason || "Failed to send event"));
                    })
                    .receive("timeout", () => {
                        console.error(`[PhoenixSocket] Event ${event} timeout`);
                        reject(new Error("Event timeout"));
                    });
            });
        },

        /**
         * Broadcast task created event
         */
        broadcastTaskCreated: (task: any): Promise<any> => {
            return phoenixSocketInstance.push("task:create", { task });
        },

        /**
         * Broadcast task updated event
         */
        broadcastTaskUpdated: (task: any): Promise<any> => {
            return phoenixSocketInstance.push("task:update", { task });
        },

        /**
         * Broadcast task deleted event
         */
        broadcastTaskDeleted: (taskId: string): Promise<any> => {
            return phoenixSocketInstance.push("task:delete", { taskId });
        },

        /**
         * Broadcast tasks reordered event
         */
        broadcastTasksReordered: (tasks: any[]): Promise<any> => {
            return phoenixSocketInstance.push("tasks:reorder", { tasks });
        },

        /**
         * Leave the current channel
         */
        leaveChannel: (): void => {
            if (channel) {
                console.log("[PhoenixSocket] Leaving channel");
                channel.leave();
                channel = null;
                projectId = null;
            }
        },

        /**
         * Disconnect the socket
         */
        disconnect: (): void => {
            phoenixSocketInstance.leaveChannel();
            if (socket) {
                console.log("[PhoenixSocket] Disconnecting socket");
                socket.disconnect();
                socket = null;
            }
            isConnecting = false;
        },

        /**
         * Check if connected to socket
         */
        isConnected: (): boolean => {
            return socket !== null && socket.isConnected();
        },

        /**
         * Check if joined to a project channel
         */
        isInChannel: (): boolean => {
            return channel !== null && channel.state === "joined";
        },

        /**
         * Get current project ID
         */
        getCurrentProjectId: (): string | null => {
            return projectId;
        },

        /**
         * Update callbacks
         */
        updateCallbacks: (cb: SocketCallbacks): void => {
            callbacks = { ...callbacks, ...cb };
        }
    };
};

// Create singleton instance
const phoenixSocketInstance = createPhoenixSocketManager();
export const phoenixSocket = phoenixSocketInstance;

// 브라우저 콘솔 디버깅 헬퍼
// 사용법: __phoenixDebug.status()  → 연결 상태 확인
//         __phoenixDebug.ping()    → 채널 양방향 통신 테스트
(window as any).__phoenixDebug = {
    ping: () => phoenixSocketInstance.push("sync:ping", {}),
    status: () => ({
        connected: phoenixSocketInstance.isConnected(),
        inChannel: phoenixSocketInstance.isInChannel(),
        projectId: phoenixSocketInstance.getCurrentProjectId(),
    }),
};