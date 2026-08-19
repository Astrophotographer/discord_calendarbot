# 디스코드 월간 캘린더 봇 설계안

## 목표

디스코드 일정 채널에 고정된 `📅 월간 캘린더 열기` 버튼을 게시하고, 사용자가 웹 월간 캘린더에서 날짜를 눌러 일정을 추가·수정·삭제할 수 있게 한다. 생성·수정된 일정은 Google Calendar와 동기화한다.

## 추천 구조

```text
Discord 일정 채널
  └─ 캘린더 열기 버튼
       ↓
웹 캘린더 (Discord 로그인)
  ├─ 월간 그리드 / 이전·다음 달
  ├─ 날짜 클릭 → 일정 추가 모달
  ├─ 일정 클릭 → 수정·삭제
  └─ Google Calendar 연결
       ↓
서버 API + 데이터베이스
  ├─ Discord 서버/채널/사용자 권한
  ├─ 일정 원본·동기화 상태
  └─ Google OAuth 토큰 암호화 저장
```

## 사용자 흐름

1. 관리자가 봇을 서버에 초대한다.
2. `/calendar setup` 명령어로 일정 채널을 지정한다.
3. 봇이 해당 채널에 월간 캘린더 링크 버튼을 게시한다.
4. 가족원이 버튼을 눌러 Discord 계정으로 로그인한다.
5. 월간 달력에서 날짜를 클릭해 제목, 시작·종료 시간, 장소, 설명을 입력한다.
6. 저장하면 캘린더 화면과 Discord 채널의 요약이 갱신된다.
7. Google Calendar 연결 사용자는 같은 일정이 Google Calendar에도 반영된다.

## Discord 봇 명령어

- `/calendar setup`: 관리자용. 일정 채널과 기본 표시 설정 지정
- `/calendar post`: 캘린더 버튼 메시지 재게시
- `/calendar refresh`: 캘린더 요약 갱신
- `/calendar link-google`: 관리자 또는 허용된 사용자만 Google OAuth 연결
- `/calendar settings`: 시간대, 공개 범위, 수정 권한 설정
- `/calendar help`: 사용법 안내

## 일정 권한

- 관리자: 서버 설정, Google Calendar 연결, 일정 삭제, 사용자 권한 관리
- 가족원: 일정 조회, 일정 추가, 본인이 만든 일정 수정·삭제
- 선택 설정: 모든 가족원이 다른 사람이 만든 일정도 수정할 수 있게 허용

기본값은 실수 방지를 위해 `작성자 본인 수정·삭제`로 둔다.

## Google Calendar 동기화

초기 버전은 다음 중 하나로 범위를 제한한다.

1. **단일 공유 캘린더 방식(추천)**: 운영용 Google Calendar 하나를 연결하고 모든 일정이 그 캘린더에 저장된다.
2. 사용자별 개인 캘린더 방식: 사용자마다 OAuth를 받고 각자의 캘린더에 저장한다. 개인정보·권한·충돌 처리가 복잡해지므로 2단계 기능으로 미룬다.

추천 기본값은 단일 공유 캘린더, 시간대 `Asia/Seoul`, 일정 생성·수정·삭제의 양방향 동기화다.

## 봇 등록 및 배포

### Discord

1. Discord Developer Portal에서 애플리케이션을 생성한다.
2. Bot을 생성하고 토큰은 환경변수에만 저장한다.
3. OAuth2 URL Generator에서 `bot`과 `applications.commands` 스코프를 선택한다.
4. 최소 권한으로 `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`를 부여한다.
5. 생성된 초대 링크로 서버에 봇을 등록한다.

### Google

1. Google Cloud 프로젝트를 생성한다.
2. Google Calendar API를 활성화한다.
3. OAuth 동의 화면과 Web 애플리케이션 클라이언트를 생성한다.
4. 운영 도메인을 redirect URI로 등록한다.

### 실행 환경

웹 화면과 봇 API를 같은 Node.js 애플리케이션으로 운영하고, PostgreSQL 또는 SQLite를 사용한다. 외부 공개를 위해 HTTPS 도메인과 지속 실행 가능한 호스팅이 필요하다.

## MVP 범위

- Discord 봇 등록 및 `/calendar setup`
- 월간 달력 UI
- 일정 추가·수정·삭제
- Discord 로그인
- 단일 Google Calendar 연결
- Asia/Seoul 시간대
- 캘린더 버튼 메시지 재게시

반복 일정, 참석자 RSVP, 역할별 권한, 다중 Google Calendar는 MVP 이후 기능으로 둔다.

## 보안·운영 원칙

- Discord 봇 토큰과 Google OAuth 비밀키는 채팅이나 소스 코드에 넣지 않는다.
- Google 토큰은 암호화해 저장하고 연결 해제 기능을 제공한다.
- 공개 캘린더 링크는 기본 비활성화한다.
- 모든 일정 변경은 사용자 ID와 시간으로 로그를 남긴다.
- Discord 채널에는 개인정보가 포함된 일정 상세를 그대로 게시하지 않고, 필요하면 제목·시간만 요약한다.
