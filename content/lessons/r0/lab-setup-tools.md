---
id: lab-setup-tools
title: "Dựng máy (1/3): công cụ và phụ lục macOS"
level: practice
kind: lab
minutes: 25
roles: [backend, odoo, frontend, mobile, qa, devops, data]
prereq: [monorepo-tour]
summary: Cài công cụ make doctor kiểm, rồi phụ lục macOS mà make doctor chưa kiểm (bash 5, flock, Java, shim setsid, grpcurl, Docker hoặc Colima). Check là make doctor sạch.
owner_team: platform
verified: 2026-11-26
goals:
  - Chạy make doctor ra "Required local tools are installed."
  - Giải thích vì sao macOS cần bash 5, flock, Java và một shim setsid, mỗi thứ chỉ ra được file dùng nó
  - Kiểm bằng tay năm thứ make doctor chưa kiểm
sources:
  - scripts/doctor.sh
  - scripts/dev-start.sh
  - scripts/dev-stop.sh
  - tc-api:Makefile
---

## Khởi động

```reveal
title: make doctor chạy file nào?
Chỉ gọi `./scripts/doctor.sh`, từ gốc bản clone (`tc-api:Makefile:371-372`).
```

```reveal
title: Lab này có cần secret dev hay quyền GCP không?
Không: `make doctor` chỉ kiểm `gcloud` đã cài, không gọi GCP.
```

## Hiểu

Hai lớp công cụ: thứ `make doctor` kiểm, và phụ lục macOS cho các script viết cho Linux.

```tree
title: Công cụ trên máy dev tc-api
Máy dev | macOS hoặc Linux
  make doctor kiểm | scripts/doctor.sh
    go | build, test
    air | hot reload
    bun, node | frontend bizapp_next
    docker | e2e, testcontainers
    gcloud | make secrets
    golangci-lint, buf, gofumpt | lint, proto, format
  Phụ lục macOS, kiểm tay | make doctor chưa kiểm
    bash 5 | mapfile, declare -A
    flock | khoá file ở pr-wait
    Java | make gen-api TARGET=farmhub
    setsid | tách tiến trình khi make start
    grpcurl | gọi thử tc-services
```

| Công cụ | Vì sao cần | Bằng chứng |
|---|---|---|
| Chín thứ `make doctor` kiểm | Thiếu một là thoát mã 1 | `scripts/doctor.sh:49-57` |
| `make doctor FIX=1` | Không tự cài, chỉ in lệnh | `scripts/doctor.sh:35-47` |
| Go 1.25 trở lên | Module khai `go 1.25.0` | `services/tc-services/go.mod:3` |
| bash 4 trở lên | macOS có 3.2, thiếu `mapfile` | `services/farmgate/scripts/object-store.sh:100` |
| `flock` | `pr-wait` dừng nếu thiếu | `plugins:plugins/techcoop-workflow/scripts/pr-wait:100` |
| Java | JAR `openapi-generator-cli` cho gen-api | `tc-api:Makefile:332-336` |
| `setsid` | `make stop` giết cả nhóm bằng PID âm | `scripts/dev-stop.sh:44-46` |

| Shim setsid | `make stop` | Bằng chứng |
|---|---|---|
| Chỉ `exec "$@"` | Sót tiến trình con, giữ cổng | `scripts/dev-stop.sh:46` |
| Perl `POSIX::setsid` rồi `exec` | Giết được cả cây | khối dưới |

```bash
mkdir -p ~/.local/bin
cat > ~/.local/bin/setsid <<'EOF'
#!/usr/bin/perl
use POSIX ();
POSIX::setsid();
exec @ARGV or die "setsid: cannot exec $ARGV[0]: $!\n";
EOF
chmod +x ~/.local/bin/setsid
```

## Làm

```lab
title: Cài công cụ và làm make doctor sạch
env: macOS có Homebrew (Linux bỏ qua bước 1, 4), đã clone `tc-api`, đứng ở gốc bản clone
1. Cài Go, Node 22 và gói Homebrew của phụ lục
$ brew install go bash flock jq gh openjdk@17 node@22
= brew báo cài xong; openjdk@17 và node@22 là keg-only nên chưa có trong PATH
? Repo không ghi phiên bản Java; 17 đã chạy được.
2. Đưa các thư mục bin lên đầu PATH (thêm vào ~/.zshrc)
$ export PATH="$HOME/.local/bin:/opt/homebrew/opt/openjdk@17/bin:/opt/homebrew/opt/node@22/bin:/opt/homebrew/bin:$(go env GOPATH)/bin:$PATH"
$ bash --version | head -1
$ java -version
= bash in phiên bản 5.x; java in một phiên bản, không báo "Unable to locate a Java Runtime"
? Linux: link cài Go ở `scripts/doctor.sh:37`.
3. Kiểm Go, cài công cụ Go
$ go version
$ go install github.com/air-verse/air@latest
$ go install github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.12.2
$ go install mvdan.cc/gofumpt@v0.7.0
$ go install github.com/bufbuild/buf/cmd/buf@latest
$ go install github.com/fullstorydev/grpcurl/cmd/grpcurl@latest
= go version in go1.25 hoặc mới hơn; năm binary nằm trong $(go env GOPATH)/bin
? Nguồn lệnh: `scripts/doctor.sh:38-44` và Đọc thêm.
4. Tạo shim setsid từ khối bash ở trên, rồi kiểm
$ command -v setsid
$ bash -c 'setsid sh -c "ps -o pid=,pgid= -p \$\$" & wait'
= command -v in ~/.local/bin/setsid; hai số in ra bằng nhau (tiến trình con là trưởng nhóm của chính nó)
? Hai số khác nhau: shim không gọi setsid().
5. Cài Bun 1.4.5 theo https://github.com/oven-sh/bun/releases/tag/bun-v1.4.5, cài gcloud theo https://cloud.google.com/sdk/docs/install
$ bun --version
= bun --version in 1.4.5
6. Cài Docker Desktop, OrbStack hoặc Colima (Colima: xem bảng dưới)
$ docker info
= docker info in thông tin server, không báo "Cannot connect to the Docker daemon"
7. Chạy make doctor
$ make doctor
= Mọi dòng là OK:, dòng cuối "Required local tools are installed."
? Còn MISSING: make doctor FIX=1 (`tc-api:README.md:52`).
```


| Docker | Testcontainers cần | Bằng chứng |
|---|---|---|
| Docker Desktop, OrbStack | Không cần gì thêm | |
| Colima | Đặt `DOCKER_HOST` tới socket Colima và `TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock` | `services/shared/pgtest/pgtest.go:156` |

```check
title: Đã dựng xong công cụ khi
- [ ] make doctor sạch :: Dán dòng cuối cho mentor
- [ ] bash 5, flock, java chạy được
- [ ] Shim setsid in hai số bằng nhau
- [ ] grpcurl, docker info chạy được
```

## Kiểm tra

```quiz
? make doctor sạch. Đủ để chạy make gen-api TARGET=farmhub chưa?
- Đủ, doctor kiểm mọi công cụ
+ Chưa chắc, doctor không kiểm Java
- Chưa, còn cần secret GCP
! `openapi-generator-cli` là JAR (`integration/e2e/runner/Dockerfile.e2e-runner:71-72`).

? Shim setsid chỉ có exec "$@". make stop thì sao?
- Vẫn dừng hết nhờ PID trong .dev/pids
+ Server con sống, giữ cổng
- Báo lỗi không tìm thấy setsid
! `kill -TERM -- -<pid>` giết cả nhóm (`scripts/dev-stop.sh:44-46`).

? macOS có bash rồi, sao cần bash Homebrew?
- bash macOS không chạy được Makefile
- make doctor từ chối bash cũ
+ bash 3.2 thiếu mapfile, declare -A
! `services/farmgate/scripts/object-store.sh:100`; `make doctor` là script `sh`.

? make doctor báo MISSING: bun. Làm gì trước?
- Cài Bun mới nhất từ trang chủ
+ Cài đúng Bun 1.4.5 theo link FIX=1
- Bỏ qua, Bun chỉ cho frontend
! `services/bizapp_next/package.json:6` ghim `bun@1.4.5`.
```

## Đọc thêm

- `scripts/doctor.sh`: danh sách công cụ, lệnh cài.
- [Testcontainers với Colima](https://golang.testcontainers.org/system_requirements/using_colima/), [buf](https://buf.build/docs/installation), [grpcurl](https://github.com/fullstorydev/grpcurl): lệnh ngoài repo.
