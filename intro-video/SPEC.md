# SPEC: TechCoop Academy, "Từ tường chữ đến bản đồ" (storyline A)

GOAL:    a new Tech hire ends wanting to open the Academy: "pick my role, learn the systems by picture".
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps, silent (no music source on this machine).
TIME:    64.2 s x 30 = 1926 frames.

LOOK:    the product's own surface, never a dark void.
         ground Stone #f5f5f4 (app --bg), surface #ffffff, ink #1c1917, body #3d3935, muted #6f6a65,
         rule #d6d3d1. Accent teal #008282 only on: the picked role, the selected node, the reveal
         world and the end card. Risk red #c0262d only on the -25% tile and the hot calendar row.
         Display: Be Vietnam Pro 700, 96-132 px, tracking -2%. Body/UI: Inter 400-600, UI text >= 26 px
         after scale. Mono (text wall, citations): JetBrains Mono.
         Medium: the product UI rebuilt from the live build (labels, numbers, colours verbatim),
         shadow 0 6px 20px rgba(0,130,130,.06) like the app; no grain, no vignette, no glow.
OBJECTS: the real system-map.md text; the real system map SVG (37 nodes, 54 edges); the 8 real
         role cards; the farmgate panel; the isometric story stage of two lessons (geometry, labels and step state captured from the app); quiz question 1 of
         "Một khoản giải ngân"; the role house SVG for Backend; the brand mark from index.html; a
         black macOS-style arrow cursor 56 px tall.
MOTION:  enter power3.out 0.45 s; UI state changes power2.out 0.25 s; camera moves expo.inOut 0.6 s;
         staggers 2-3 frames; cursor travel power2.inOut 0.7 s, click = scale 0.86 for 3 frames.
         One hero move per shot, everything else holds.

SHOTS:
  S1  0.0-3.6   wall: system-map.md scrolls up (60% left), type stack lands right:
                "Ngày đầu ở TechCoop" / "16 hệ thống" / "Đọc từ đâu?" (0.3 / 1.3 / 2.3 s).
  S2  3.6-10.5  wall lines shrink into bars that settle into the map's 5 bands; nodes pop band by
                band, edges draw; the tc-services node grows to fill the frame and becomes the teal
                world; "TechCoop Academy" + mark + "Lộ trình có thứ tự cho người mới vào team Tech".
  S3  10.5-14.5 "Chọn vai trò để có lộ trình riêng": 8 role cards; cursor clicks Backend Engineer (Go),
                card turns teal-tinted, the others drop to 35%, "99 bài · khoảng 24 giờ 38 phút" punches.
  S4  14.5-19.5 map at 1.55x around farmgate; cursor clicks farmgate, node turns teal, its 4 edges
                light with labels, the rest dims; farmgate panel slides in with 4 connections.
  S5  23.3-36.9 hero: the app's isometric stage, lesson "TechCoop đứng giữa", 5 of its 11 steps
                (1, 3, 5, 6, 8 at 1.0 / 3.5 / 6.0 / 8.7 / 11.2 s). Slabs pop in, each flow draws with its
                arrow, packets travel the path, labels pop, the step title wipes in top left, the metric
                bar counts (Ngày 0 -> 31, nhà rang nợ 1,025 tỷ -> 0, TechCoop thu thêm 25), timeline advances.
  S5b 36.9-46.7 same stage for systems, lesson "Một khoản giải ngân": steps Confirm, Outbox, Service Bus,
                FarmLink nhận, Active, Chi tiền, Post (1.2-1.3 s each); side panel shows the step name and
                the five metrics (DR state, FarmLink status, dư nợ, đã chi, sự kiện vừa đi).
  S6  46.7-52.2 quiz: cursor picks B "FarmLink, rồi báo về FarmNet"; green; explanation with the
                code citation opens; "Mọi khẳng định đều dẫn về file trong repo".
  S7  52.2-57.7 payoff: the Backend house builds row by row, connectors draw, progress bars fill
                (illustrative), "138 bài" counts up, "225 thuật ngữ · 589 câu hỏi · 344 bước lab".
  S8  57.7-64.2 claim "Từ ngày đầu đến khi tự ship được thay đổi xuyên hệ thống" (2.6 s), cut to teal:
                mark strokes draw, wordmark wipes, button "Bắt đầu: Học ở TechCoop Academy thế nào"
                lands and holds 2.5 s.

BANNED:  dark void; glow/particles; gradients; three cards in a row; KPI grid; title over a dimmed
         screenshot; docked logo; everything fade-and-slide-up; text moving while read; invented UI.
QA:      frames 0, 2.5, 5, 7.5, 9.5, 12.5, 16.5, 22.5, 27.5, 32.5, 36, 40.5.
