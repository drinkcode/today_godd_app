/**
 * E2E 암호화 모듈 (KEK/DEK 2계층 키 구조)
 *
 * - DEK (Data Encryption Key): 랜덤 생성, 실제 데이터 암호화
 * - KEK (Key Encryption Key): 비밀번호에서 PBKDF2로 파생, DEK를 감싸는 용도
 * - 모든 암호화: AES-256-GCM (WebCrypto API)
 * - 암호화 대상: name, description (2개 필드만)
 */

import type { Task } from './types';

// ============================================================================
// 타입 정의
// ============================================================================

export interface EncryptionMeta {
    e2eEnabled: boolean;
    encryptedDek: string | null;   // base64
    dekIv: string | null;          // base64
    kekSalt: string | null;        // base64
    kekIterations: number;
    encryptionVersion: number;
    hasRecoveryKey: boolean;
}

export interface EncryptedTaskPayload {
    id: string;
    encryptedName: string;         // base64(IV + ciphertext + tag)
    encryptedDescription: string;  // base64(IV + ciphertext + tag)
    // 평문 유지 필드
    isGroup: boolean;
    parentId: string | null;
    color: string;
    isCollapsed?: boolean;
    start?: string;
    end?: string;
    pinToToday?: boolean;
    pinToTop?: boolean;
    tags?: string[];
    tagPriorities?: Record<string, number>;
}

interface KeySet {
    kek: CryptoKey;
    dek: CryptoKey;
    rawDek: ArrayBuffer;
}

// ============================================================================
// 모듈 상태 (메모리에만 보유, 절대 persist 안 함)
// ============================================================================

let currentKeys: KeySet | null = null;
let currentMeta: EncryptionMeta | null = null;

// ============================================================================
// 키 파생 및 관리
// ============================================================================

/** 비밀번호에서 KEK를 PBKDF2로 파생 */
async function deriveKEK(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveKey']
    );

    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
}

/** 새 DEK (256-bit AES-GCM 키) 생성 */
async function generateDEK(): Promise<{ key: CryptoKey; raw: ArrayBuffer }> {
    const key = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        true,  // extractable (raw bytes 추출 필요)
        ['encrypt', 'decrypt']
    );
    const raw = await crypto.subtle.exportKey('raw', key);
    return { key, raw };
}

/** DEK를 KEK로 감싸기 (AES-GCM encrypt) */
async function wrapDEK(rawDek: ArrayBuffer, kek: CryptoKey): Promise<{ encrypted: ArrayBuffer; iv: Uint8Array }> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv as BufferSource },
        kek,
        rawDek
    );
    return { encrypted, iv };
}

/** 감싸진 DEK를 KEK로 풀기 (AES-GCM decrypt) */
async function unwrapDEK(encryptedDek: ArrayBuffer, iv: Uint8Array, kek: CryptoKey): Promise<{ key: CryptoKey; raw: ArrayBuffer }> {
    const raw = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as BufferSource },
        kek,
        encryptedDek
    );

    // non-extractable로 import하여 메모리 안전성 확보
    const key = await crypto.subtle.importKey(
        'raw',
        raw,
        { name: 'AES-GCM', length: 256 },
        false,  // non-extractable
        ['encrypt', 'decrypt']
    );

    return { key, raw };
}

// ============================================================================
// 필드 암호화/복호화
// ============================================================================

/** 단일 문자열 필드 암호화 → ArrayBuffer (IV + ciphertext + GCM tag) */
async function encryptField(plaintext: string, dek: CryptoKey): Promise<ArrayBuffer> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoder = new TextEncoder();
    const ciphertext = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        dek,
        encoder.encode(plaintext)
    );

    // IV(12) + ciphertext(N) + GCM tag(16, included in ciphertext by WebCrypto)
    const result = new Uint8Array(12 + ciphertext.byteLength);
    result.set(iv, 0);
    result.set(new Uint8Array(ciphertext), 12);
    return result.buffer;
}

/** 암호화된 필드 복호화 → 문자열 */
async function decryptField(data: ArrayBuffer, dek: CryptoKey): Promise<string> {
    const arr = new Uint8Array(data);
    const iv = arr.slice(0, 12);
    const ciphertext = arr.slice(12);

    const plaintext = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        dek,
        ciphertext
    );

    return new TextDecoder().decode(plaintext);
}

// ============================================================================
// Base64 유틸
// ============================================================================

function arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

// ============================================================================
// 태스크 레벨 암호화/복호화
// ============================================================================

/** 태스크의 name, description, tags, tagPriorities를 암호화하여 전송용 페이로드 생성 */
export async function encryptTask(task: Task): Promise<Record<string, any>> {
    if (!currentKeys) throw new Error('Encryption not initialized');

    const [encName, encDesc, encTags, encTagPri] = await Promise.all([
        encryptField(task.name || '', currentKeys.dek),
        encryptField(task.description || '', currentKeys.dek),
        encryptField(JSON.stringify(task.tags || []), currentKeys.dek),
        encryptField(JSON.stringify(task.tagPriorities || {}), currentKeys.dek),
    ]);

    return {
        id: task.id,
        encryptedName: arrayBufferToBase64(encName),
        encryptedDescription: arrayBufferToBase64(encDesc),
        encryptedTags: arrayBufferToBase64(encTags),
        encryptedTagPriorities: arrayBufferToBase64(encTagPri),
        isGroup: task.isGroup,
        parentId: task.parentId,
        color: task.color,
        isCollapsed: task.isCollapsed,
        start: task.start,
        end: task.end,
        pinToToday: task.pinToToday,
        pinToTop: task.pinToTop,
        assigneeMemberId: task.assigneeMemberId ?? null,
    };
}

/** 서버에서 받은 암호화된 페이로드를 복호화하여 Task로 변환 */
export async function decryptTask(payload: any): Promise<Task> {
    if (!currentKeys) throw new Error('Encryption not initialized');

    let name = payload.name || '';
    let description = payload.description || '';

    if (payload.encryptedName) {
        try {
            name = await decryptField(base64ToArrayBuffer(payload.encryptedName), currentKeys.dek);
        } catch (e) {
            console.error(`[Crypto] Failed to decrypt name for task ${payload.id}:`, e);
            name = '[복호화 실패]';
        }
    }

    if (payload.encryptedDescription) {
        try {
            description = await decryptField(base64ToArrayBuffer(payload.encryptedDescription), currentKeys.dek);
        } catch (e) {
            console.error(`[Crypto] Failed to decrypt description for task ${payload.id}:`, e);
            description = '';
        }
    }

    let tags: string[] = payload.tags || [];
    let tagPriorities: Record<string, number> = payload.tagPriorities || {};

    if (payload.encryptedTags) {
        try {
            const decrypted = await decryptField(base64ToArrayBuffer(payload.encryptedTags), currentKeys.dek);
            tags = JSON.parse(decrypted);
        } catch (e) {
            console.error(`[Crypto] Failed to decrypt tags for task ${payload.id}:`, e);
            tags = [];
        }
    }

    if (payload.encryptedTagPriorities) {
        try {
            const decrypted = await decryptField(base64ToArrayBuffer(payload.encryptedTagPriorities), currentKeys.dek);
            tagPriorities = JSON.parse(decrypted);
        } catch (e) {
            console.error(`[Crypto] Failed to decrypt tagPriorities for task ${payload.id}:`, e);
            tagPriorities = {};
        }
    }

    return {
        id: payload.id,
        name,
        description,
        isGroup: payload.isGroup,
        parentId: payload.parentId,
        color: payload.color,
        isCollapsed: payload.isCollapsed,
        start: payload.start,
        end: payload.end,
        pinToToday: payload.pinToToday,
        pinToTop: payload.pinToTop,
        tags,
        tagPriorities,
        assigneeMemberId: payload.assigneeMemberId ?? null,
    };
}

/** 태스크 배열 일괄 복호화 */
export async function decryptTasks(payloads: any[]): Promise<Task[]> {
    return Promise.all(payloads.map(p => decryptTask(p)));
}

/** PATCH용: name/description/tags/tagPriorities 암호화한 부분 페이로드 생성 */
export async function encryptPatchPayload(fields: Record<string, any>): Promise<Record<string, any>> {
    if (!currentKeys) throw new Error('Encryption not initialized');

    const result: Record<string, any> = { ...fields };

    if ('name' in fields) {
        result.encryptedName = arrayBufferToBase64(
            await encryptField(fields.name || '', currentKeys.dek)
        );
        delete result.name;
    }

    if ('description' in fields) {
        result.encryptedDescription = arrayBufferToBase64(
            await encryptField(fields.description || '', currentKeys.dek)
        );
        delete result.description;
    }

    if ('tags' in fields) {
        result.encryptedTags = arrayBufferToBase64(
            await encryptField(JSON.stringify(fields.tags || []), currentKeys.dek)
        );
        delete result.tags;
    }

    if ('tagPriorities' in fields) {
        result.encryptedTagPriorities = arrayBufferToBase64(
            await encryptField(JSON.stringify(fields.tagPriorities || {}), currentKeys.dek)
        );
        delete result.tagPriorities;
    }

    return result;
}

// ============================================================================
// 태그 가중치 암호화/복호화
// ============================================================================

/** 태그 가중치 맵을 암호화하여 base64 문자열로 반환 */
export async function encryptTagWeights(weights: Record<string, number>): Promise<string> {
    if (!currentKeys) throw new Error('Encryption not initialized');
    const encrypted = await encryptField(JSON.stringify(weights), currentKeys.dek);
    return arrayBufferToBase64(encrypted);
}

/** 암호화된 태그 가중치를 복호화하여 맵으로 반환 */
export async function decryptTagWeights(encryptedBase64: string): Promise<Record<string, number>> {
    if (!currentKeys) throw new Error('Encryption not initialized');
    const decrypted = await decryptField(base64ToArrayBuffer(encryptedBase64), currentKeys.dek);
    return JSON.parse(decrypted);
}

// ============================================================================
// Context Recall 데이터 암호화/복호화
// ============================================================================

/** Context Recall 데이터를 암호화하여 base64 문자열로 반환 */
export async function encryptContextRecallData(data: Record<string, any>): Promise<string> {
    if (!currentKeys) throw new Error('Encryption not initialized');
    const encrypted = await encryptField(JSON.stringify(data), currentKeys.dek);
    return arrayBufferToBase64(encrypted);
}

/** 암호화된 Context Recall 데이터를 복호화하여 객체로 반환 */
export async function decryptContextRecallData(encryptedBase64: string): Promise<Record<string, any>> {
    if (!currentKeys) throw new Error('Encryption not initialized');
    const decrypted = await decryptField(base64ToArrayBuffer(encryptedBase64), currentKeys.dek);
    return JSON.parse(decrypted);
}

// ============================================================================
// 초기화 / 정리
// ============================================================================

/** 서버에서 암호화 메타 로드 + 비밀번호로 KEK 파생 + DEK 언래핑 */
export async function initializeEncryption(password: string, meta: EncryptionMeta): Promise<void> {
    if (!meta.e2eEnabled || !meta.encryptedDek || !meta.dekIv || !meta.kekSalt) {
        throw new Error('Invalid encryption metadata');
    }

    const salt = new Uint8Array(base64ToArrayBuffer(meta.kekSalt));
    const kek = await deriveKEK(password, salt, meta.kekIterations);

    const encDek = base64ToArrayBuffer(meta.encryptedDek);
    const dekIv = new Uint8Array(base64ToArrayBuffer(meta.dekIv));

    const { key: dek, raw: rawDek } = await unwrapDEK(encDek, dekIv, kek);

    currentKeys = { kek, dek, rawDek };
    currentMeta = meta;

    console.log('[Crypto] E2E 암호화 초기화 완료');
}

/** 키 메모리 정리 (프로젝트 전환, 로그아웃 시 호출) */
export function clearKeys(): void {
    currentKeys = null;
    currentMeta = null;
    console.log('[Crypto] 키 정리 완료');
}

/** E2E 메타만 정리 (키는 유지 — saveBulk에서 평문 전송 가능하도록) */
export function markE2EDisabled(): void {
    currentMeta = null;
}

/** 초기화 여부 확인 */
export function isInitialized(): boolean {
    return currentKeys !== null;
}

/** 현재 E2E 활성화 여부 */
export function isE2EEnabled(): boolean {
    return currentMeta?.e2eEnabled === true;
}

// ============================================================================
// DEK 저장/복원 (새로고침·앱 재시작 시 비밀번호 재입력 방지)
// ============================================================================

const DEK_KEY = (id: string) => `e2e_dek_${id}`;

/**
 * DEK를 저장. require_password_every_access에 따라 storage 선택:
 * - true  → sessionStorage (탭/앱 종료 시 삭제 → 매번 비밀번호)
 * - false → localStorage  (앱 재시작에도 유지)
 */
export function persistDEK(projectId: string, requireEveryAccess: boolean): void {
    if (!currentKeys) return;
    const key = DEK_KEY(projectId);
    const value = arrayBufferToBase64(currentKeys.rawDek);
    if (requireEveryAccess) {
        sessionStorage.setItem(key, value);
        localStorage.removeItem(key);  // 이전 localStorage 잔류 제거
    } else {
        localStorage.setItem(key, value);
        sessionStorage.setItem(key, value);  // 세션 내에서도 사용 가능
    }
    console.log(`[Crypto] DEK 저장됨 (${requireEveryAccess ? 'sessionStorage' : 'localStorage'})`);
}

/** 하위 호환: 기존 persistDEKToSession 호출 → sessionStorage에만 저장 */
export function persistDEKToSession(projectId: string): void {
    if (!currentKeys) return;
    sessionStorage.setItem(DEK_KEY(projectId), arrayBufferToBase64(currentKeys.rawDek));
    console.log('[Crypto] DEK sessionStorage에 저장됨');
}

/** DEK 복원: localStorage 먼저, 없으면 sessionStorage 확인 */
export async function restoreDEK(projectId: string, meta: EncryptionMeta): Promise<boolean> {
    const key = DEK_KEY(projectId);
    const stored = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (!stored) return false;

    try {
        const rawDek = base64ToArrayBuffer(stored);
        const dek = await crypto.subtle.importKey(
            'raw', rawDek,
            { name: 'AES-GCM', length: 256 },
            false, ['encrypt', 'decrypt']
        );
        currentKeys = { kek: null as any, dek, rawDek };
        currentMeta = meta;
        console.log('[Crypto] DEK 복원됨');
        return true;
    } catch (e) {
        console.warn('[Crypto] DEK 복원 실패:', e);
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
        return false;
    }
}

/** 하위 호환: 기존 restoreDEKFromSession → restoreDEK로 위임 */
export async function restoreDEKFromSession(projectId: string, meta: EncryptionMeta): Promise<boolean> {
    return restoreDEK(projectId, meta);
}

/** DEK 삭제 (양쪽 storage 모두) */
export function clearDEK(projectId: string): void {
    const key = DEK_KEY(projectId);
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
}

/** 하위 호환: 기존 clearDEKFromSession → clearDEK로 위임 */
export function clearDEKFromSession(projectId: string): void {
    clearDEK(projectId);
}

// ============================================================================
// 멤버 DEK 래핑/언래핑 (멤버 토큰 기반)
// ============================================================================

export interface MemberEncryptionMeta {
    memberEncryptedDek: string;  // base64
    memberDekIv: string;         // base64
    memberKekSalt: string;       // base64
}

/** 멤버 토큰으로 DEK를 래핑 (멤버 생성 시 owner가 호출) */
export async function wrapDEKForMember(rawToken: string, rawDEK: ArrayBuffer): Promise<MemberEncryptionMeta> {
    const salt = crypto.getRandomValues(new Uint8Array(32));
    const memberKEK = await deriveKEK(rawToken, salt, 100_000);
    const { encrypted, iv } = await wrapDEK(rawDEK, memberKEK);
    return {
        memberEncryptedDek: arrayBufferToBase64(encrypted),
        memberDekIv: arrayBufferToBase64(iv.buffer as ArrayBuffer),
        memberKekSalt: arrayBufferToBase64(salt.buffer as ArrayBuffer),
    };
}

/** 멤버 토큰으로 DEK 언래핑 후 암호화 초기화 (멤버 접속 시 호출) */
export async function initializeEncryptionFromMember(
    rawToken: string,
    memberMeta: MemberEncryptionMeta,
    encryptionMeta: EncryptionMeta
): Promise<void> {
    const salt = new Uint8Array(base64ToArrayBuffer(memberMeta.memberKekSalt));
    const memberKEK = await deriveKEK(rawToken, salt, 100_000);

    const encDek = base64ToArrayBuffer(memberMeta.memberEncryptedDek);
    const dekIv = new Uint8Array(base64ToArrayBuffer(memberMeta.memberDekIv));

    const { key: dek, raw: rawDek } = await unwrapDEK(encDek, dekIv, memberKEK);

    currentKeys = { kek: memberKEK, dek, rawDek };
    currentMeta = encryptionMeta;

    console.log('[Crypto] 멤버 토큰으로 E2E 암호화 초기화 완료');
}

/** 현재 메모리의 rawDek 반환 (멤버 DEK 래핑용) */
export function getRawDEK(): ArrayBuffer | null {
    return currentKeys?.rawDek ?? null;
}

// ============================================================================
// E2E 활성화 (기존 프로젝트에 처음 E2E 적용)
// ============================================================================

/** 새 E2E 키 세트 생성 (활성화 시 호출) */
export async function generateE2EKeys(password: string): Promise<{
    encryptedDek: string;
    dekIv: string;
    kekSalt: string;
    kekIterations: number;
    recoveryKey: string;
    recoveryEncryptedDek: string;
    recoveryDekIv: string;
    recoveryKeyHash: string;
}> {
    // 1. DEK 생성
    const { key: dek, raw: rawDek } = await generateDEK();

    // 2. KEK 파생 (비밀번호 → PBKDF2)
    const kekSalt = crypto.getRandomValues(new Uint8Array(32));
    const kekIterations = 100_000;
    const kek = await deriveKEK(password, kekSalt, kekIterations);

    // 3. DEK를 KEK로 감싸기
    const { encrypted: encDek, iv: dekIv } = await wrapDEK(rawDek, kek);

    // 4. 복구키 생성
    const recoveryKeyBytes = crypto.getRandomValues(new Uint8Array(32));
    const recoveryKey = arrayBufferToBase64(recoveryKeyBytes.buffer);

    // 5. 복구키에서 KEK 파생 (고정 salt 사용)
    const recoveryKek = await deriveKEK(recoveryKey, new Uint8Array(32), kekIterations);
    const { encrypted: recoveryEncDek, iv: recoveryDekIv } = await wrapDEK(rawDek, recoveryKek);

    // 6. 복구키 해시 (서버 검증용)
    const recoveryHashBuffer = await crypto.subtle.digest('SHA-256', recoveryKeyBytes);
    const recoveryKeyHash = arrayBufferToBase64(recoveryHashBuffer);

    // 7. 현재 키 세트 저장
    currentKeys = { kek, dek, rawDek };
    currentMeta = {
        e2eEnabled: true,
        encryptedDek: arrayBufferToBase64(encDek),
        dekIv: arrayBufferToBase64(dekIv.buffer as ArrayBuffer),
        kekSalt: arrayBufferToBase64(kekSalt.buffer as ArrayBuffer),
        kekIterations,
        encryptionVersion: 1,
        hasRecoveryKey: true,
    };

    return {
        encryptedDek: arrayBufferToBase64(encDek),
        dekIv: arrayBufferToBase64(dekIv.buffer as ArrayBuffer),
        kekSalt: arrayBufferToBase64(kekSalt.buffer as ArrayBuffer),
        kekIterations,
        recoveryKey,
        recoveryEncryptedDek: arrayBufferToBase64(recoveryEncDek),
        recoveryDekIv: arrayBufferToBase64(recoveryDekIv.buffer as ArrayBuffer),
        recoveryKeyHash,
    };
}

// ============================================================================
// 비밀번호 변경 (DEK는 불변, KEK만 교체)
// ============================================================================

/** 비밀번호 변경: 기존 DEK를 새 비밀번호의 KEK로 다시 감싸기 */
export async function rewrapDEKForPasswordChange(newPassword: string): Promise<{
    encryptedDek: string;
    dekIv: string;
    kekSalt: string;
    kekIterations: number;
}> {
    if (!currentKeys) throw new Error('Encryption not initialized');

    const kekSalt = crypto.getRandomValues(new Uint8Array(32));
    const kekIterations = currentMeta?.kekIterations || 100_000;
    const newKek = await deriveKEK(newPassword, kekSalt, kekIterations);
    const { encrypted: encDek, iv: dekIv } = await wrapDEK(currentKeys.rawDek, newKek);

    // 현재 KEK 업데이트
    currentKeys.kek = newKek;

    return {
        encryptedDek: arrayBufferToBase64(encDek),
        dekIv: arrayBufferToBase64(dekIv.buffer as ArrayBuffer),
        kekSalt: arrayBufferToBase64(kekSalt.buffer as ArrayBuffer),
        kekIterations,
    };
}

// ============================================================================
// 암호화 메타 API 헬퍼
// ============================================================================

/** 서버에서 암호화 메타데이터 가져오기 */
export async function fetchEncryptionMeta(projectId: string): Promise<EncryptionMeta> {
    const response = await fetch(`/api/projects/${projectId}/encryption-meta`, {
        credentials: 'include',
    });
    if (!response.ok) throw new Error(`Failed to fetch encryption meta: ${response.status}`);
    return response.json();
}

// ============================================================================
// 이미지 파일 암호화/복호화 (파일별 독립 키 — 프로젝트 DEK와 무관)
// ============================================================================

/** 이미지 파일을 랜덤 AES-256-GCM 키로 암호화 */
export async function encryptImageFile(data: ArrayBuffer): Promise<{ encrypted: ArrayBuffer; key: string }> {
    const key = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']
    );
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encrypted), iv.length);
    const rawKey = await crypto.subtle.exportKey('raw', key);
    return { encrypted: combined.buffer, key: arrayBufferToBase64(rawKey) };
}

/** 암호화된 이미지 파일을 키로 복호화 */
export async function decryptImageFile(combined: ArrayBuffer, keyBase64: string): Promise<ArrayBuffer> {
    const data = new Uint8Array(combined);
    const iv = data.slice(0, 12);
    const encrypted = data.slice(12);
    const rawKey = base64ToArrayBuffer(keyBase64);
    const key = await crypto.subtle.importKey(
        'raw', rawKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
    );
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
}
