# GanttPhoenix 프로젝트 구조 분석 보고서

> 분석 일자: 2025년 11월 3일
> 프로젝트 경로: `C:\Users\User\Documents\Dropbox\drinkcode\gantt\gantt_phoenix`

## 📋 목차

1. [프로젝트 개요](#1-프로젝트-개요)
2. [기술 스택](#2-기술-스택)
3. [디렉토리 구조](#3-디렉토리-구조)
4. [데이터베이스 설계](#4-데이터베이스-설계)
5. [API 엔드포인트](#5-api-엔드포인트)
6. [프론트엔드 아키텍처](#6-프론트엔드-아키텍처)
7. [백엔드 아키텍처](#7-백엔드-아키텍처)
8. [실시간 통신](#8-실시간-통신)
9. [보안 및 인증](#9-보안-및-인증)
10. [설정 및 환경](#10-설정-및-환경)
11. [주요 의존성](#11-주요-의존성)
12. [아키텍처 패턴](#12-아키텍처-패턴)
13. [최근 변경사항](#13-최근-변경사항)

---

## 1. 프로젝트 개요

**GanttPhoenix**는 실시간 협업이 가능한 웹 기반 Gantt 차트 및 캔버스 시각화 애플리케이션입니다.

### 핵심 기능
- 📊 **Gantt 차트 관리**: 프로젝트 일정 및 작업 관리
- 🎨 **캔버스 기반 시각화**: HTML5 Canvas API를 활용한 드로잉 및 노트
- 🔄 **실시간 협업**: WebSocket을 통한 즉각적인 동기화
- 🔐 **프로젝트 보안**: 선택적 비밀번호 보호
- 💾 **영속성**: PostgreSQL 데이터베이스 및 로컬 스토리지

---

## 2. 기술 스택

### Backend
| 기술 | 버전 | 설명 |
|------|------|------|
| **Elixir** | 1.14 | 함수형 프로그래밍 언어 |
| **Phoenix** | 1.7.21 | 웹 프레임워크 |
| **Ecto** | 3.13.4 | 데이터베이스 ORM |
| **PostgreSQL** | - | 관계형 데이터베이스 |
| **Postgrex** | 0.21.1 | PostgreSQL 드라이버 |

### Frontend
| 기술 | 버전 | 설명 |
|------|------|------|
| **TypeScript** | - | 타입 안정성을 위한 JavaScript 슈퍼셋 |
| **HTML5 Canvas** | - | 그래픽 렌더링 |
| **Tailwind CSS** | 3.3.2 | 유틸리티 기반 CSS 프레임워크 |
| **esbuild** | 0.17.11 | JavaScript/TypeScript 번들러 |

### 실시간 통신
- **Phoenix Channels**: WebSocket 기반 실시간 통신
- **Phoenix LiveView**: 0.20.17 (서버 렌더링 실시간 UI)

---

## 3. 디렉토리 구조

### 전체 구조 개요
```
gantt_phoenix/
├── assets/                 # 프론트엔드 자원 (TypeScript, CSS)
├── config/                 # 애플리케이션 설정
├── lib/                    # Elixir 소스 코드
│   ├── gantt_phoenix/     # 비즈니스 로직 (Context)
│   └── gantt_phoenix_web/ # 웹 인터페이스 (Controllers, Views)
├── priv/                   # 비공개 애플리케이션 파일
│   ├── repo/              # 데이터베이스 마이그레이션
│   └── static/            # 컴파일된 정적 자원
├── test/                   # 테스트 스위트
├── deps/                   # Elixir 의존성
├── _build/                # 컴파일된 아티팩트
├── mix.exs                # 프로젝트 매니페스트
└── mix.lock              # 잠긴 의존성 버전
```

### Frontend 구조 (assets/)

#### TypeScript 모듈 (18개, 총 4,493줄)

| 모듈 | 줄 수 | 주요 기능 |
|------|-------|----------|
| `canvas.ts` | 2,821 | 캔버스 렌더링 및 드로잉 로직 |
| `render.ts` | 841 | 렌더링 파이프라인 |
| `data.ts` | 831 | 데이터 구조 관리 |
| `dragdrop.ts` | 35,199 | 드래그 앤 드롭 구현 |
| `tasks.ts` | 30,776 | 작업 관리 작업 |
| `projectManager.ts` | 35,039 | 프로젝트 관리 UI |
| `postgresApi.ts` | 21,424 | 백엔드 API 통신 |
| `canvasStorage.ts` | 21,999 | LocalStorage 영속성 |
| `modal.ts` | 31,875 | 모달 대화상자 관리 |
| `syncManager.ts` | 8,377 | 실시간 데이터 동기화 |
| `utils.ts` | 26,805 | 유틸리티 함수 |
| `imageUpload.ts` | 9,940 | 이미지 업로드 처리 |
| `eventHandlers.ts` | 11,487 | 이벤트 위임 및 처리 |
| `colorManager.ts` | 8,887 | 색상 관리 |
| `types.ts` | 5,982 | TypeScript 타입 정의 |
| `config.ts` | 1,963 | 설정 상수 |
| `main.ts` | 3,749 | 애플리케이션 진입점 |

### Backend 구조 (lib/)

#### Context 모듈 (lib/gantt_phoenix/)
```
lib/gantt_phoenix/
├── application.ex          # OTP 애플리케이션 감독자
├── repo.ex                # Ecto 저장소 설정
├── projects/              # 프로젝트 컨텍스트
│   └── project.ex        # 프로젝트 스키마
└── canvas/               # 캔버스 컨텍스트
    ├── note.ex          # 노트 스키마
    ├── element.ex       # 요소 스키마
    ├── connection.ex    # 연결 스키마
    └── state.ex        # 상태 스키마
```

#### Web 모듈 (lib/gantt_phoenix_web/)
```
lib/gantt_phoenix_web/
├── controllers/           # HTTP 컨트롤러 (8개)
│   ├── page_controller.ex
│   ├── project_controller.ex
│   ├── canvas_controller.ex
│   └── ...
├── channels/             # WebSocket 채널
│   ├── project_channel.ex
│   └── user_socket.ex
├── components/           # Phoenix 컴포넌트
│   └── layouts/
└── router.ex            # 라우팅 정의
```

---

## 4. 데이터베이스 설계

### 테이블 구조

#### 1. projects 테이블
```sql
CREATE TABLE projects (
    id VARCHAR PRIMARY KEY,              -- UUID 문자열
    name VARCHAR NOT NULL,               -- 프로젝트 이름
    description TEXT,                     -- 설명
    password_hash VARCHAR,                -- PBKDF2 해시된 비밀번호
    is_public BOOLEAN DEFAULT false,     -- 공개 여부
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);
```

#### 2. canvas_notes 테이블
```sql
CREATE TABLE canvas_notes (
    id VARCHAR PRIMARY KEY,
    project_id VARCHAR REFERENCES projects(id),
    task_id VARCHAR,
    title TEXT,
    content TEXT,
    x FLOAT,
    y FLOAT,
    width FLOAT,
    height FLOAT,
    color VARCHAR,
    bg_color VARCHAR,
    z_index INTEGER,
    font_size FLOAT DEFAULT 1.0,
    scroll_offset FLOAT DEFAULT 0.0,
    is_markdown BOOLEAN DEFAULT false,
    tags JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX ON canvas_notes(project_id);
CREATE INDEX ON canvas_notes(project_id, task_id);
```

#### 3. canvas_elements 테이블
```sql
CREATE TABLE canvas_elements (
    id VARCHAR PRIMARY KEY,
    project_id VARCHAR REFERENCES projects(id),
    type VARCHAR,           -- 'text', 'rect', 'circle', 'line'
    x FLOAT,
    y FLOAT,
    width FLOAT,
    height FLOAT,
    radius FLOAT,
    text TEXT,
    font_size INTEGER,
    font_weight VARCHAR,
    font_style VARCHAR,
    text_decoration VARCHAR,
    fill VARCHAR,
    stroke VARCHAR,
    stroke_width INTEGER,
    z_index INTEGER,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX ON canvas_elements(project_id);
CREATE INDEX ON canvas_elements(project_id, type);
```

#### 4. canvas_connections 테이블
```sql
CREATE TABLE canvas_connections (
    id SERIAL PRIMARY KEY,
    project_id VARCHAR REFERENCES projects(id),
    source_id VARCHAR,
    target_id VARCHAR,
    type VARCHAR DEFAULT 'relation',  -- 'relation', 'dependency', 'reference'
    label TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

CREATE UNIQUE INDEX ON canvas_connections(project_id, source_id, target_id);
```

#### 5. canvas_state 테이블
```sql
CREATE TABLE canvas_state (
    id VARCHAR DEFAULT 'default',
    project_id VARCHAR REFERENCES projects(id),
    zoom FLOAT DEFAULT 1.0,
    pan_x FLOAT DEFAULT 0.0,
    pan_y FLOAT DEFAULT 0.0,
    last_modified TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (id, project_id)
);
```

---

## 5. API 엔드포인트

### REST API 구조

#### 프로젝트 관리
| 메서드 | 엔드포인트 | 설명 |
|--------|------------|------|
| GET | `/api/projects` | 공개 프로젝트 목록 조회 |
| POST | `/api/projects` | 새 프로젝트 생성 |
| GET | `/api/projects/:id/info` | 프로젝트 정보 조회 |
| POST | `/api/projects/:id/auth` | 프로젝트 인증 |

#### 캔버스 노트
| 메서드 | 엔드포인트 | 설명 |
|--------|------------|------|
| GET | `/api/postgres/:project_id/notes` | 노트 목록 조회 |
| POST | `/api/postgres/:project_id/notes` | 노트 생성/수정 (upsert) |
| DELETE | `/api/postgres/:project_id/notes/:id` | 노트 삭제 |

#### 캔버스 요소
| 메서드 | 엔드포인트 | 설명 |
|--------|------------|------|
| GET | `/api/postgres/:project_id/canvas-elements` | 요소 목록 조회 |
| POST | `/api/postgres/:project_id/canvas-elements` | 요소 생성/수정 |
| DELETE | `/api/postgres/:project_id/canvas-elements/:id` | 요소 삭제 |

#### 캔버스 연결
| 메서드 | 엔드포인트 | 설명 |
|--------|------------|------|
| GET | `/api/postgres/:project_id/connections` | 연결 목록 조회 |
| POST | `/api/postgres/:project_id/connections` | 연결 생성/수정 |
| DELETE | `/api/postgres/:project_id/connections/:id` | 연결 삭제 |

#### 캔버스 상태
| 메서드 | 엔드포인트 | 설명 |
|--------|------------|------|
| GET | `/api/postgres/:project_id/canvas-state` | 상태 조회 |
| POST | `/api/postgres/:project_id/canvas-state` | 상태 업데이트 |

#### 초기화
| 메서드 | 엔드포인트 | 설명 |
|--------|------------|------|
| POST | `/api/postgres/initialize` | 프로젝트 초기화 |

### WebSocket 엔드포인트
- `/socket` - 메인 WebSocket 연결
- `/live` - Phoenix LiveView 소켓
- `/phoenix/live_reload/socket` - 개발 환경 실시간 리로드

---

## 6. 프론트엔드 아키텍처

### TypeScript 인터페이스

```typescript
// 주요 타입 정의
interface Task {
    id: string;
    name: string;
    startDate: Date;
    endDate: Date;
    progress: number;
    dependencies: string[];
    children?: Task[];
}

interface CanvasNote {
    id: string;
    projectId: string;
    taskId?: string;
    title: string;
    content: string;
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    bgColor: string;
    zIndex: number;
    fontSize: number;
    isMarkdown: boolean;
    tags: Record<string, any>;
}

interface CanvasElement {
    id: string;
    projectId: string;
    type: 'text' | 'rect' | 'circle' | 'line';
    x: number;
    y: number;
    width?: number;
    height?: number;
    radius?: number;
    text?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    zIndex: number;
}

interface CanvasConnection {
    id: number;
    projectId: string;
    sourceId: string;
    targetId: string;
    type: 'relation' | 'dependency' | 'reference';
    label?: string;
}
```

### 모듈 의존성 그래프

```
main.ts
  ├── projectManager.ts
  │   ├── postgresApi.ts
  │   └── modal.ts
  ├── canvas.ts
  │   ├── render.ts
  │   ├── eventHandlers.ts
  │   └── dragdrop.ts
  ├── data.ts
  │   └── canvasStorage.ts
  └── syncManager.ts
      └── postgresApi.ts
```

### 주요 기능 구현

#### 1. Canvas 렌더링 시스템
- **파일**: `canvas.ts`, `render.ts`
- **기능**:
  - HTML5 Canvas API 활용
  - 더블 버퍼링으로 부드러운 렌더링
  - 줌/팬 지원
  - 레이어 기반 z-index 관리

#### 2. 데이터 동기화
- **파일**: `syncManager.ts`, `postgresApi.ts`
- **기능**:
  - WebSocket을 통한 실시간 동기화
  - 낙관적 업데이트
  - 충돌 해결 메커니즘
  - 로컬 스토리지 캐싱

#### 3. 드래그 앤 드롭
- **파일**: `dragdrop.ts`
- **기능**:
  - 작업 재정렬
  - 요소 이동
  - 연결 생성
  - 스냅 그리드

---

## 7. 백엔드 아키텍처

### Context Pattern 구조

```elixir
# Context 모듈 예시 (lib/gantt_phoenix/projects.ex)
defmodule GanttPhoenix.Projects do
  import Ecto.Query
  alias GanttPhoenix.Repo
  alias GanttPhoenix.Projects.Project

  # 공개 프로젝트 목록
  def list_projects do
    Repo.all(from p in Project, where: p.is_public == true)
  end

  # 프로젝트 조회
  def get_project!(id), do: Repo.get!(Project, id)

  # 프로젝트 생성
  def create_project(attrs \\ %{}) do
    %Project{}
    |> Project.changeset(attrs)
    |> Repo.insert()
  end

  # 프로젝트 인증
  def authenticate_project(id, password) do
    with project <- get_project!(id),
         true <- Pbkdf2.verify_pass(password, project.password_hash) do
      {:ok, project}
    else
      _ -> {:error, :unauthorized}
    end
  end
end
```

### Controller 패턴

```elixir
# Controller 예시 (lib/gantt_phoenix_web/controllers/project_controller.ex)
defmodule GanttPhoenixWeb.ProjectController do
  use GanttPhoenixWeb, :controller
  alias GanttPhoenix.Projects

  def index(conn, _params) do
    projects = Projects.list_projects()
    json(conn, %{projects: projects})
  end

  def create(conn, %{"project" => project_params}) do
    case Projects.create_project(project_params) do
      {:ok, project} ->
        json(conn, %{success: true, project_id: project.id})
      {:error, changeset} ->
        conn
        |> put_status(:unprocessable_entity)
        |> put_view(json: GanttPhoenixWeb.ChangesetJSON)
        |> render(:error, changeset: changeset)
    end
  end
end
```

---

## 8. 실시간 통신

### Phoenix Channels 구현

#### Channel 구조
```elixir
# lib/gantt_phoenix_web/channels/project_channel.ex
defmodule GanttPhoenixWeb.ProjectChannel do
  use GanttPhoenixWeb, :channel

  def join("project:" <> project_id, _params, socket) do
    if authorized?(project_id, socket) do
      {:ok, assign(socket, :project_id, project_id)}
    else
      {:error, %{reason: "unauthorized"}}
    end
  end

  def handle_in("task:create", params, socket) do
    broadcast!(socket, "task:created", params)
    {:reply, :ok, socket}
  end

  def handle_in("canvas:note:update", params, socket) do
    broadcast!(socket, "canvas:note:updated", params)
    {:reply, :ok, socket}
  end
end
```

### 이벤트 타입

| 이벤트 | 방향 | 설명 |
|--------|------|------|
| `task:created` | Server → Clients | 새 작업 생성 알림 |
| `task:updated` | Server → Clients | 작업 수정 알림 |
| `task:deleted` | Server → Clients | 작업 삭제 알림 |
| `tasks:reordered` | Server → Clients | 작업 순서 변경 알림 |
| `canvas:note:updated` | Server → Clients | 노트 수정 알림 |
| `canvas:note:deleted` | Server → Clients | 노트 삭제 알림 |

---

## 9. 보안 및 인증

### 인증 메커니즘

#### 1. 세션 기반 인증
- 최대 10개 프로젝트 ID를 세션에 저장
- 세션 타임아웃: 설정 가능
- 쿠키 기반 세션 관리

#### 2. 비밀번호 보호
- **알고리즘**: PBKDF2 (pbkdf2_elixir 라이브러리)
- **솔트**: 자동 생성
- **반복 횟수**: 기본값 사용
- **저장**: password_hash 필드

#### 3. 접근 제어
```elixir
# 세션 확인
defp authorized?(project_id, socket) do
  authorized_projects = get_session(socket, :authorized_projects) || []
  project_id in authorized_projects
end

# 프로젝트 인증 저장
def store_authorization(conn, project_id) do
  authorized_projects = get_session(conn, :authorized_projects) || []
  updated_projects = Enum.take([project_id | authorized_projects], 10)
  put_session(conn, :authorized_projects, updated_projects)
end
```

---

## 10. 설정 및 환경

### 개발 환경 설정 (config/dev.exs)

```elixir
# 데이터베이스 설정
config :gantt_phoenix, GanttPhoenix.Repo,
  username: "drinkcode",
  password: "Q!t7mXp^Lw29#Ks@@@",
  hostname: "192.168.0.4",
  port: 30432,
  database: "gantt",
  pool_size: 10

# 서버 설정
config :gantt_phoenix, GanttPhoenixWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 4000],
  check_origin: false,
  code_reloader: true,
  debug_errors: true,
  secret_key_base: "+P2SRtTUOrXGPzLHYvyZ+DEvAMnf+oogHpQXOFkfo8ZOzB9pmlBP/pZWlznIwrVL"

# 자동 빌드 워처
config :gantt_phoenix, GanttPhoenixWeb.Endpoint,
  watchers: [
    esbuild: {Esbuild, :install_and_run, [:default, ~w(--sourcemap=inline --watch)]},
    tailwind: {Tailwind, :install_and_run, [:default, ~w(--watch)]}
  ]
```

### 프로덕션 설정 (config/prod.exs)

```elixir
config :gantt_phoenix, GanttPhoenixWeb.Endpoint,
  cache_static_manifest: "priv/static/cache_manifest.json"

config :logger, level: :info
```

### 빌드 설정

#### esbuild 설정 (config/config.exs)
```elixir
config :esbuild,
  version: "0.17.11",
  default: [
    args: ~w(js/app.js --bundle --target=es2020 --outdir=../priv/static/assets --external:/fonts/* --external:/images/*),
    cd: Path.expand("../assets", __DIR__),
    env: %{"NODE_PATH" => Path.expand("../deps", __DIR__)}
  ]
```

#### Tailwind 설정 (assets/tailwind.config.js)
```javascript
module.exports = {
  content: [
    './js/**/*.js',
    '../lib/*_web.ex',
    '../lib/*_web/**/*.*ex'
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

---

## 11. 주요 의존성

### 프로덕션 의존성

| 패키지 | 버전 | 용도 |
|--------|------|------|
| `phoenix` | ~> 1.7.10 | 웹 프레임워크 |
| `phoenix_ecto` | ~> 4.4 | Ecto Phoenix 통합 |
| `ecto_sql` | ~> 3.10 | SQL 데이터베이스 어댑터 |
| `postgrex` | >= 0.0.0 | PostgreSQL 드라이버 |
| `phoenix_html` | ~> 3.3 | HTML 헬퍼 |
| `phoenix_live_view` | ~> 0.20.1 | 실시간 UI |
| `pbkdf2_elixir` | ~> 2.0 | 비밀번호 해싱 |
| `uuid` | ~> 1.1 | UUID 생성 |
| `jason` | ~> 1.2 | JSON 인코딩/디코딩 |
| `plug_cowboy` | ~> 2.5 | HTTP 서버 |

### 개발 의존성

| 패키지 | 버전 | 용도 |
|--------|------|------|
| `phoenix_live_reload` | ~> 1.2 | 코드 실시간 리로드 |
| `phoenix_live_dashboard` | ~> 0.8.2 | 모니터링 대시보드 |
| `esbuild` | ~> 0.8 | JS/TS 번들링 |
| `tailwind` | ~> 0.2.0 | CSS 프레임워크 |
| `floki` | >= 0.30.0 | HTML 파서 (테스트용) |

---

## 12. 아키텍처 패턴

### 1. MVC with Context Pattern

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ HTTP Request
       ▼
┌─────────────┐
│   Router    │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Controller  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Context   │ ← Business Logic Layer
└──────┬──────┘
       │
       ▼
┌─────────────┐
│    Repo     │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  PostgreSQL │
└─────────────┘
```

### 2. Real-time Communication Flow

```
┌──────────┐     WebSocket      ┌──────────┐
│ Client A │ ◄──────────────────► │  Server  │
└──────────┘                     └────┬─────┘
                                      │
                                  Broadcast
                                      │
┌──────────┐                     ┌────▼─────┐
│ Client B │ ◄─────────────────── │ Channel  │
└──────────┘                     └──────────┘
```

### 3. Frontend Architecture

```
main.ts (Entry Point)
    │
    ├── ProjectManager
    │   ├── UI Components
    │   └── API Client
    │
    ├── Canvas System
    │   ├── Renderer
    │   ├── Event Handlers
    │   └── Drag & Drop
    │
    └── Sync Manager
        ├── WebSocket Client
        └── Local Storage
```

---

## 13. 최근 변경사항

### Git Status (2025년 11월 3일)

#### 새로 추가된 파일
```
A  lib/gantt_phoenix_web/channels/project_channel.ex
A  lib/gantt_phoenix_web/channels/user_socket.ex
```

#### 수정된 파일
```
M  lib/gantt_phoenix_web/components/layouts/root.html.heex
M  lib/gantt_phoenix_web/controllers/project_controller.ex
M  lib/gantt_phoenix_web/endpoint.ex
```

### 최근 커밋
- **커밋 해시**: `27fdff3`
- **메시지**: `init`
- **설명**: 초기 프로젝트 설정

---

## 📝 특별 설계 결정 사항

### 1. String UUID 사용
- **이유**: 분산 시스템 환경 대비
- **장점**: 충돌 없는 고유 식별자 생성

### 2. Upsert 패턴
- **구현**: `INSERT ... ON CONFLICT DO UPDATE`
- **장점**: 멱등성 보장, 동시성 문제 해결

### 3. 세션 기반 인증
- **특징**: 사용자 계정 없이 프로젝트 단위 인증
- **제한**: 최대 10개 프로젝트 동시 접근

### 4. Canvas API 선택
- **선택**: SVG 대신 HTML5 Canvas
- **이유**: 고성능 렌더링, 픽셀 단위 제어

### 5. 마이크로서비스 준비
- **설계**: REST API로 프론트/백엔드 완전 분리
- **장점**: 독립적 배포 및 확장 가능

---

## 🚀 향후 개선 제안

1. **성능 최적화**
   - 캔버스 렌더링 최적화 (가상 DOM 패턴)
   - 데이터베이스 쿼리 최적화
   - WebSocket 메시지 배칭

2. **기능 확장**
   - 사용자 계정 시스템
   - 파일 첨부 기능
   - 버전 관리 및 히스토리
   - 내보내기/가져오기 기능

3. **보안 강화**
   - Rate limiting
   - CSRF 보호
   - Content Security Policy

4. **개발자 경험**
   - 자동화된 테스트 추가
   - CI/CD 파이프라인 구축
   - 문서화 개선

---

## 📚 참고 문서

- [Phoenix Framework Documentation](https://hexdocs.pm/phoenix)
- [Ecto Documentation](https://hexdocs.pm/ecto)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [HTML5 Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)

---

*이 문서는 2025년 11월 3일 프로젝트 분석을 기반으로 작성되었습니다.*