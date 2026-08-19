# 달력봇

디스코드 일정 채널에 월간 달력을 보여주고, 버튼을 누르면 웹에서 일정을 추가·수정·삭제할 수 있는 MVP입니다.

## 지금 가능한 기능

- 달력 이름 설정: 기본 `커뮤니티 달력`
- 월간 달력 그리드와 이전 달·다음 달 이동
- 날짜 클릭으로 일정 추가
- 일정 수정·삭제
- SQLite 저장
- 디스코드 `/calendar setup`, `/calendar post`, `/calendar name` 슬래시 명령어 등록 코드
- 달력 이름과 웹 캘린더 링크가 포함된 디스코드 메시지 생성

## 실행

```bash
cp .env.example .env
npm install
npm run dev
```

브라우저에서 `http://localhost:3000/?server=demo-server`를 엽니다.

## Discord 봇 등록

1. Discord Developer Portal에서 Application을 만듭니다.
2. Bot 메뉴에서 봇을 추가하고 토큰은 `.env`의 `DISCORD_BOT_TOKEN`에만 넣습니다.
3. OAuth2 URL Generator에서 `bot`, `applications.commands`를 선택합니다.
4. 권한은 우선 `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`만 선택합니다.
5. 생성된 초대 URL로 우리 서버에 봇을 초대합니다.
6. `.env`에 Application ID를 `DISCORD_APPLICATION_ID`로 입력합니다.

현재 명령어 등록과 메시지 payload 생성까지 포함되어 있으며, 서버별 저장소와 실제 slash-command interaction 연결은 다음 연결 단계에서 마무리합니다. 토큰은 채팅이나 Git에 올리지 마세요.

## Docker로 실행

DGX Spark 같은 ARM64 Linux 장비에서는 Docker Compose로 웹 서버와 봇을 함께 실행할 수 있습니다.

```bash
cp .env.example .env
# .env에 새로 발급한 Discord 토큰과 Application ID 입력
docker compose up -d --build
docker compose logs -f bot
```

웹 서버는 `3000` 포트로 실행되고, 봇은 `restart: unless-stopped` 설정으로 장비가 재부팅되어도 자동 재시작됩니다. 기존에 채팅에 노출된 토큰은 사용하지 말고 Discord Developer Portal에서 반드시 새 토큰을 발급하세요.

## 다음 단계

- Discord 로그인 및 서버별 권한
- Google Calendar OAuth 양방향 동기화
- 1일 전·1시간 전·10분 전 사전 알림
- 10개 언어 번역 파일과 서버별 언어 설정
- 공개 배포용 Docker/호스팅 설정
