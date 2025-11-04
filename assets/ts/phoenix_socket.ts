// Phoenix Socket Connection Manager
// Phoenix 라이브러리는 CDN에서 전역으로 로드됨
declare const Phoenix: any;

interface SocketCallbacks {
    onTaskCreated?: (payload: any) => void;
    onTaskUpdated?: (payload: any) => void;
    onTaskDeleted?: (payload: any) => void;
    onTasksReordered?: (payload: any) => void;
    onCanvasNoteUpdated?: (payload: any) => void;
    onCanvasNoteDeleted?: (payload: any) => void;
}

class PhoenixSocketManager {
    private socket: any | null = null;
    private channel: any | null = null;
    private projectId: string | null = null;
    private callbacks: SocketCallbacks = {};
    private isConnecting: boolean = false;

    constructor() {
        console.log("[PhoenixSocket] Manager initialized");
    }

    /**
     * Initialize socket connection
     */
    public connect(): void {
        if (this.socket && this.socket.isConnected()) {
            console.log("[PhoenixSocket] Already connected");
            return;
        }

        if (this.isConnecting) {
            console.log("[PhoenixSocket] Connection already in progress");
            return;
        }

        this.isConnecting = true;

        // Get the current host from window location or use default
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host || 'localhost:4000';
        const socketUrl = `${protocol}//${host}/socket`;

        console.log("[PhoenixSocket] Connecting to:", socketUrl);

        // Create socket with params
        this.socket = new (window as any).Phoenix.Socket(socketUrl, {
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
        this.socket.connect();

        // Socket event handlers
        this.socket.onOpen(() => {
            console.log("[PhoenixSocket] Connection established");
            this.isConnecting = false;
        });

        this.socket.onClose(() => {
            console.log("[PhoenixSocket] Connection closed");
            this.isConnecting = false;
        });

        this.socket.onError((error) => {
            console.error("[PhoenixSocket] Connection error:", error);
            this.isConnecting = false;
        });
    }

    /**
     * Join a project channel
     */
    public joinProject(projectId: string, callbacks?: SocketCallbacks): Promise<void> {
        return new Promise((resolve, reject) => {
            if (!this.socket) {
                reject(new Error("Socket not connected"));
                return;
            }

            // Leave previous channel if exists
            if (this.channel) {
                this.leaveChannel();
            }

            this.projectId = projectId;
            this.callbacks = callbacks || {};

            console.log(`[PhoenixSocket] Joining project channel: project:${projectId}`);

            // Create and join channel
            this.channel = this.socket.channel(`project:${projectId}`, {});

            // Set up event listeners
            this.setupChannelListeners();

            // Join the channel
            this.channel.join()
                .receive("ok", (resp) => {
                    console.log("[PhoenixSocket] Joined project channel successfully", resp);
                    resolve();
                })
                .receive("error", (resp) => {
                    console.error("[PhoenixSocket] Unable to join project channel", resp);
                    reject(new Error(resp.reason || "Failed to join channel"));
                })
                .receive("timeout", () => {
                    console.error("[PhoenixSocket] Timeout joining project channel");
                    reject(new Error("Timeout joining channel"));
                });
        });
    }

    /**
     * Setup channel event listeners
     */
    private setupChannelListeners(): void {
        if (!this.channel) return;

        // Task events
        this.channel.on("task:created", (payload) => {
            console.log("[PhoenixSocket] Received task:created", payload);
            if (this.callbacks.onTaskCreated) {
                this.callbacks.onTaskCreated(payload);
            }
        });

        this.channel.on("task:updated", (payload) => {
            console.log("[PhoenixSocket] Received task:updated", payload);
            if (this.callbacks.onTaskUpdated) {
                this.callbacks.onTaskUpdated(payload);
            }
        });

        this.channel.on("task:deleted", (payload) => {
            console.log("[PhoenixSocket] Received task:deleted", payload);
            if (this.callbacks.onTaskDeleted) {
                this.callbacks.onTaskDeleted(payload);
            }
        });

        this.channel.on("tasks:reordered", (payload) => {
            console.log("[PhoenixSocket] Received tasks:reordered", payload);
            if (this.callbacks.onTasksReordered) {
                this.callbacks.onTasksReordered(payload);
            }
        });

        // Canvas events
        this.channel.on("canvas:note:updated", (payload) => {
            console.log("[PhoenixSocket] Received canvas:note:updated", payload);
            if (this.callbacks.onCanvasNoteUpdated) {
                this.callbacks.onCanvasNoteUpdated(payload);
            }
        });

        this.channel.on("canvas:note:deleted", (payload) => {
            console.log("[PhoenixSocket] Received canvas:note:deleted", payload);
            if (this.callbacks.onCanvasNoteDeleted) {
                this.callbacks.onCanvasNoteDeleted(payload);
            }
        });
    }

    /**
     * Send an event to the channel
     */
    public push(event: string, payload: any): Promise<any> {
        return new Promise((resolve, reject) => {
            if (!this.channel) {
                reject(new Error("Not connected to any channel"));
                return;
            }

            console.log(`[PhoenixSocket] Pushing event: ${event}`, payload);

            this.channel.push(event, payload)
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
    }

    /**
     * Broadcast task created event
     */
    public broadcastTaskCreated(task: any): Promise<any> {
        return this.push("task:create", { task });
    }

    /**
     * Broadcast task updated event
     */
    public broadcastTaskUpdated(task: any): Promise<any> {
        return this.push("task:update", { task });
    }

    /**
     * Broadcast task deleted event
     */
    public broadcastTaskDeleted(taskId: string): Promise<any> {
        return this.push("task:delete", { taskId });
    }

    /**
     * Broadcast tasks reordered event
     */
    public broadcastTasksReordered(tasks: any[]): Promise<any> {
        return this.push("tasks:reorder", { tasks });
    }

    /**
     * Leave the current channel
     */
    public leaveChannel(): void {
        if (this.channel) {
            console.log("[PhoenixSocket] Leaving channel");
            this.channel.leave();
            this.channel = null;
            this.projectId = null;
        }
    }

    /**
     * Disconnect the socket
     */
    public disconnect(): void {
        this.leaveChannel();
        if (this.socket) {
            console.log("[PhoenixSocket] Disconnecting socket");
            this.socket.disconnect();
            this.socket = null;
        }
        this.isConnecting = false;
    }

    /**
     * Check if connected to socket
     */
    public isConnected(): boolean {
        return this.socket !== null && this.socket.isConnected();
    }

    /**
     * Check if joined to a project channel
     */
    public isInChannel(): boolean {
        return this.channel !== null && this.channel.state === "joined";
    }

    /**
     * Get current project ID
     */
    public getCurrentProjectId(): string | null {
        return this.projectId;
    }

    /**
     * Update callbacks
     */
    public updateCallbacks(callbacks: SocketCallbacks): void {
        this.callbacks = { ...this.callbacks, ...callbacks };
    }
}

// Create singleton instance
const phoenixSocket = new PhoenixSocketManager();

// 전역으로 노출 (다른 모듈에서 사용 가능)
if (typeof window !== 'undefined') {
    (window as any).phoenixSocket = phoenixSocket;
}