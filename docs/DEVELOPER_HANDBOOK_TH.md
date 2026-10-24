# PEAK — คู่มือสำหรับนักพัฒนาที่รับช่วงต่อ

ตรวจสอบจาก source code ของ `peak-client` และ `peak-server` วันที่ 12 ตุลาคม 2026 (ปรับส่วน validation/permission วันที่ 24 ตุลาคม 2026)

เอกสารนี้อธิบายโครงสร้าง วิธีพัฒนา รูปแบบ API และมาตรฐาน UI ของ PEAK (Project Evaluation & Assessment Kit) โดยยึด **permission-management ทั้ง frontend/backend เป็นโมดูลอ้างอิง** ตามที่เจ้าของโปรเจกต์กำหนด ไม่ถือว่าโมดูลอื่นที่มีหน้า UI แล้วเชื่อม API ครบทั้งหมด

คำว่า **ปัจจุบัน** หมายถึงพฤติกรรมที่อ่านพบใน source ส่วน **แนวทางงานใหม่** คือข้อแนะนำเพื่อให้พัฒนาต่อได้สม่ำเสมอ ไม่ได้หมายความว่าโค้ดทุกหน้าทำครบแล้ว การตรวจครั้งนี้เป็นการอ่านโค้ด ไม่ใช่การรับรองผลทดสอบระบบที่รันกับฐานข้อมูลจริง

## สารบัญ

1. [สิ่งที่ต้องรู้ก่อนเริ่ม](#01-prerequisites)
2. [ติดตั้งและรัน](#02-setup)
3. [โครงสร้าง frontend](#03-frontend)
4. [โครงสร้าง backend](#04-backend)
5. [รูปแบบการเขียนโค้ด](#05-conventions)
6. [เส้นทางข้อมูลและ state](#06-data-flow)
7. [API และ validation](#07-api)
8. [permission-management แบบเจาะลึก](#08-permissions)
9. [มาตรฐานสีและพื้นผิว](#09-colors)
10. [ฟอนต์ ขนาด และความหนา](#10-typography)
11. [ปุ่ม ไอคอน และ chip](#11-buttons)
12. [Alert และพฤติกรรมโต้ตอบ](#12-alerts)
13. [Layout ฟอร์ม และตาราง](#13-layout)
14. [Authentication เวลา และ audit](#14-cross-cutting)
15. [ขั้นตอนเพิ่มโมดูล](#15-new-module)
16. [ตรวจงานและส่งต่อ](#16-checklist)
17. [ข้อแตกต่างที่ต้องรู้](#17-caveats)
18. [แผนที่ไฟล์อ้างอิง](#18-reference)

<a id="01-prerequisites"></a>
## 1. สิ่งที่ต้องรู้ก่อนเริ่ม

| เรื่อง | สิ่งที่ควรทำได้ |
|---|---|
| TypeScript | แยก type/interface, union, generic, nullable, type guard และ async/await |
| React | เข้าใจ hooks, controlled input, effect cleanup, derived state และ component composition |
| Next.js App Router | แยก page/layout/loading/error, route group, dynamic route และ client/server boundary |
| UI | ใช้ MUI `sx`, theme, responsive props และ component กลาง |
| Form | React Hook Form + Zod และการแปลงค่าฟอร์มเป็น API payload |
| State | Redux Toolkit, async thunk, selector, `.unwrap()` และ local state |
| HTTP | เข้าใจ method, status, Bearer token, CORS และ response envelope |
| NestJS | Module, Controller, Service, DI, Guard, Pipe, DTO และ exception filter |
| Database | PostgreSQL, Prisma select/relation, transaction, soft delete และ constraint |
| Permission | แยก authentication, action permission และ data scope |

### เวอร์ชันที่ประกาศใน package.json

| Frontend | Backend |
|---|---|
| Next.js `16.2.10`, React/React DOM `19.2.4` | NestJS `^11.0.1` |
| MUI `^9.2.0`, Data Grid `^9.8.0` | Prisma client/adapter `^7.8.0`, PostgreSQL |
| Redux Toolkit `^2.12.0` | Passport JWT, bcrypt |
| React Hook Form `^7.81.0`, Zod `^4.4.3` | class-validator, class-transformer |
| Tailwind CSS `^4`, Base UI, shadcn | Swagger/Scalar, Pino, Throttler, ioredis |
| TypeScript `^5` | TypeScript `^5.7.3` |

ตัวเลขที่มี `^` เป็นช่วง dependency; เวอร์ชันติดตั้งจริงให้ดู lockfile ใช้ Node.js 22 ตาม Dockerfile ของทั้งสอง repo เป็นฐานสำหรับ environment ที่สอดคล้องกัน

**ข้อกำหนด Next.js ของ repo:** ก่อนเขียนหรือแก้ Next.js ให้อ่าน guide ที่เกี่ยวข้องใน `node_modules/next/dist/docs/` ตาม `AGENTS.md` อย่าอ้าง API จากความจำของเวอร์ชันเก่า เริ่มจาก `01-app/01-getting-started/03-layouts-and-pages.md` และ `05-server-and-client-components.md`

<a id="02-setup"></a>
## 2. ติดตั้งและรัน

โครงสร้างที่ใช้ในคู่มือนี้:

```text
GitHub/
├── peak-client/
└── peak-server/
```

### Backend

เตรียม PostgreSQL, schema ของระบบ และ Valkey/Redis ตาม environment ของทีม ค่าการเชื่อมต่อและ secret ขอจากผู้ดูแล ไม่ใช้บัญชี demo ใน README เก่าเป็นข้อมูลยืนยันการเข้าใช้งาน

```powershell
cd C:/Users/User/Documents/GitHub/peak-server
npm ci
# ทำเฉพาะเมื่อยังไม่มี .env เพื่อไม่ทับค่าของเดิม
Copy-Item .env.example .env
# แก้ .env ให้ตรง environment ก่อน
npm run prisma:generate
npm run start:dev
```

| ค่า config | ความหมาย |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | ค่าเริ่มต้น 5000 |
| `CORS_ORIGINS` | origin ของ client คั่นด้วย comma; ค่าเริ่มต้น `http://localhost:3000` |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | secret แยก access/refresh |
| `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL` | ค่าเริ่มต้น `15m`, `7d` |
| `VALKEY_HOST`, `VALKEY_PORT`, `VALKEY_PASSWORD` | cache connection; มีชื่อ `REDIS_*` รองรับย้อนหลัง |
| `AUTH_LOCKOUT_MAX_ATTEMPTS`, `AUTH_LOCKOUT_DURATION_SEC` | ค่าเริ่มต้น 5 ครั้ง / 900 วินาที |
| `AUTH_IDLE_TIMEOUT_SEC`, `AUTH_REMEMBER_ME_SEC` | ค่าเริ่มต้น 1800 / 2592000 วินาที |
| `TZ` | ตรวจให้ตรง `Asia/Bangkok` ตามระบบเวลาแบบ local ที่โปรเจกต์ใช้ |

ตรวจค่าที่บังคับจริงจาก `src/config/validation.schema.ts` ร่วมกับ `configuration.ts` API local อยู่ `/api`, Scalar `/docs`, Swagger `/swagger` บน port ของ server

**Database workflow:** README server ระบุให้ฐานข้อมูลเป็นเจ้าของ schema แล้วใช้ `npm run prisma:pull` (`prisma db pull && prisma generate`) หลังเปลี่ยน DB คำสั่งนี้แก้ `prisma/schema.prisma` ต้อง review diff ด้วย อย่ารัน `prisma:push`, `prisma:migrate`, `prisma:deploy` หรือ seed โดยถือว่าเป็นขั้นตอนติดตั้งทั่วไป เพียงเพราะมี script อยู่; ต้องตกลง workflow และฐานข้อมูลเป้าหมายก่อน

### Frontend

```powershell
cd C:/Users/User/Documents/GitHub/peak-client
npm ci
$env:NEXT_PUBLIC_API_URL = 'http://localhost:5000/api'
npm run dev
```

เปิด `http://localhost:3000` ค่า API มาจาก `NEXT_PUBLIC_API_URL` ถ้าไม่มีจะใช้ `src/config/app.config.json` ซึ่งตั้ง `http://localhost:5000/api` และ timeout 15000 ms ตัวแปร `NEXT_PUBLIC_*` เปิดเผยต่อ browser จึงห้ามใส่ secret; เมื่อเปลี่ยน URL สำหรับ production ต้องตรวจค่า ณ build ด้วย

### Docker

แต่ละ repo มี compose แยก dev/UAT/prod ใช้ `docker compose -f docker-compose.dev.yml up --build` ใน repo ที่ต้องการรัน โดยตรวจไฟล์และ env ก่อน

| โหมด | Client | API |
|---|---|---|
| local dev | 3000 | 5000 |
| Compose ที่ตรวจพบ | host 9110 → container 3000 | host 9111 → container 5000 |

`NEXT_PUBLIC_API_URL` ต้องเป็น URL ที่ **browser ผู้ใช้เข้าถึงได้** ส่วน `CORS_ORIGINS` ต้องตรง scheme/host/port ของ client ไม่ใช้ `*` เมื่อส่ง credentials อย่ารันหลาย environment บน host port เดียวกันพร้อมกัน

<a id="03-frontend"></a>
## 3. โครงสร้าง frontend

```text
peak-client/src/
├── app/
│   ├── layout.tsx, page.tsx, globals.css, error.tsx, not-found.tsx
│   ├── (auth)/                    # login/register
│   ├── (help)/                    # public help
│   └── (protected)/
│       ├── layout.tsx
│       ├── permission-management/
│       │   ├── user/              # page, loading, add, edit/[id]
│       │   └── group-permission/  # page, loading, add, edit/[id]
│       ├── academic-data/
│       ├── form-management/
│       └── ...                    # evaluation, score, reports ฯลฯ
├── components/
│   ├── common/                    # Button, Chip, PageHeader, DataTable ฯลฯ
│   ├── ui/                        # Base UI/shadcn primitives สำหรับ alert ฯลฯ
│   ├── alert/                     # AlertProvider และ imperative API
│   ├── auth/, providers/, layout/
│   ├── group-permission/          # schema, adapter, accordion, sections
│   ├── user/                      # UserForm
│   ├── validate/                  # schema ของบางฟีเจอร์
│   └── ...                        # component เฉพาะโมดูล
├── config/                        # app/layout/theme JSON และ typed loader
├── models/                        # API DTO/input/shared contract
├── services/                      # apiClient และ typed endpoint functions
├── redux/                         # store, typed hooks, slices
├── hooks/                         # reusable stateful behavior
├── lib/                           # auth session, cookies, utility integration
├── utils/                         # errorMessage, dateTime, confirmLeave
├── theme/                         # MUI theme, accents, surfaces, dataGrid
└── data/                          # mock/static data บางฟีเจอร์
```

`@/*` map ไป `src/*` โครงสร้างจริงไม่ได้อยู่ใต้ `src/shared/` ตาม README เก่า Route group เช่น `(protected)` ไม่เป็นส่วนของ URL ส่วน `edit/[id]` เป็น dynamic route

### หน้าที่แต่ละชั้น

| ชั้น | รับผิดชอบ | ไม่ควรนำมาใส่ |
|---|---|---|
| `app/**/page.tsx` | เชื่อม route, permission, data, form และ interaction | URL/backend protocol ซ้ำตามจุดต่าง ๆ |
| feature components | render ส่วนของฟีเจอร์ รับค่าและ callback | query DB หรือรู้ token internals |
| `components/common` | behavior/style ที่ใช้ข้ามฟีเจอร์ | business rule ของฟีเจอร์เดียว |
| `models` | type ของ response/input | React state และ network request |
| `services` | เรียก API และ unwrap `data` | dialog, router, Redux dispatch |
| `redux` / hooks | request lifecycle และ shared state | markup ของหน้า |
| form adapter/schema | validation และ form ↔ API mapping | side effect ที่ทำให้ mapping เดาไม่ได้ |

Root providers ปัจจุบัน: `StoreProvider → ThemeRegistry → AuthInitializer → AlertProvider` ใช้ provider ที่มีอยู่ ไม่สร้าง store/theme/alert ซ้ำในแต่ละหน้า

<a id="04-backend"></a>
## 4. โครงสร้าง backend

```text
peak-server/
├── prisma/schema.prisma, seed.ts
├── prisma.config.ts
└── src/
    ├── main.ts                    # prefix, CORS, validation, API docs
    ├── app.module.ts              # root DI และ global providers
    ├── config/, database/, redis/
    ├── common/                    # pagination, status resolver, time
    ├── constants/                 # auth/audit constants
    ├── response/                  # ServiceResponse, decorators, filter
    └── modules/
        ├── authentication/auth/   # JWT, auth, session
        ├── permission-management/
        │   ├── permission-management.module.ts
        │   ├── user/
        │   └── group-permission/
        ├── academic-data/
        ├── form-management/
        ├── evaluation/
        ├── scores-reports/
        ├── activity-logs/
        └── other/                 # menus, statuses
```

Feature ที่สมบูรณ์มีรูปแบบ:

```text
feature/
├── feature.module.ts
├── feature.controller.ts
├── feature.service.ts
├── dto/                           # input + validation + OpenAPI metadata
├── entity/feature.model.ts        # response model; ไม่ใช่ ORM entity
├── select/feature.select.ts       # Prisma projection + inferred row type
└── mapper/feature.mapper.ts       # DB row → public API model
```

- Group module รวม feature modules; root module import group modules
- Controller จัด route, guard, parameter, DTO, actor และ response documentation
- Service ดู business rule, reference validation, transaction, persistence และ audit
- `select` จำกัดข้อมูลตั้งแต่ query; `mapper` แปลง relation เป็น contract ของ API
- ตัวอย่าง `userSelect` ไม่เลือก `password`; `toUserModel` แปลง `statuses → status`, `user_types → user_type`
- ใช้ `satisfies Prisma.UserSelect` และ `Prisma.UserGetPayload<{ select: typeof userSelect }>` เพื่อให้ query กับ row type สอดคล้องกัน

<a id="05-conventions"></a>
## 5. รูปแบบการเขียนโค้ด

### Naming และ formatting

| สิ่งที่ตั้งชื่อ | รูปแบบ |
|---|---|
| React component/type/class | PascalCase เช่น `UserForm`, `GroupPermissionDto` |
| function/variable/hook | camelCase เช่น `toFormValues`, `useGroupPermissionLookups` |
| constant ที่เป็นชุดค่าคงที่ | UPPER_SNAKE_CASE เช่น `ACTIVE_STATUS_CODE`, `AUDIT_EVENT` |
| frontend component file | PascalCase `.tsx`; helper/service/slice มัก camelCase |
| backend file/route directory | kebab-case เช่น `group-permission.service.ts` |
| API field/DB column | snake_case ตาม contract เช่น `user_ids`, `status_code` |
| frontend-only form state | camelCase เช่น `userIds`, `allScope` แล้วแปลงก่อนส่ง |

โค้ดส่วนมากใช้ indent 2 ช่อง, semicolon, single quote และ trailing comma; บาง config ใช้ double quote ให้รักษารูปแบบไฟล์เดิม Server มี `.prettierrc` กำหนด single quote/trailing comma; client ใช้ ESLint Next core-web-vitals + TypeScript

### แนวทางงานใหม่

1. แยก `import type` เมื่อ import เพื่อ type เท่านั้น ใช้ `@/` สำหรับข้าม folder ฝั่ง client และ relative import สำหรับไฟล์ใกล้กัน
2. ใช้ `unknown` กับ error/ข้อมูลที่ยังไม่รู้ shape แล้ว narrow; หลีกเลี่ยง `any` และ cast เพื่อกลบ contract ที่ไม่ตรง
3. Component ใช้ `.tsx`; type/service/mapper ใช้ `.ts` ตั้งชื่อ handler ให้บอกการกระทำ เช่น `handleSaveDraft`, `requestDelete`
4. JSX แสดงผลและผูก event; แยก mapping/filter/business rule ที่ซับซ้อนออกเป็นฟังก์ชันทดสอบได้
5. Comment อธิบายเหตุผล ข้อจำกัด และความหมายของข้อมูล ไม่เพียงแปลชื่อฟังก์ชัน
6. ใส่ `'use client'` เมื่อใช้ hooks, event handler หรือ browser API ไม่กระจายไปทุกไฟล์; route/layout เป็น Server Component โดยค่าเริ่มต้นของ App Router
7. หน้า edit ของ reference ใช้ `useParams<{ id: string }>()`; ถ้าเขียน Server Component ที่รับ `params` ให้เปิด guide Next.js ที่ติดตั้งก่อน ไม่คัดลอก synchronous params ของเวอร์ชันเก่า
8. ห้ามอ่าน cookie/window ใน server render โดยไม่มี boundary/helper ที่รองรับ
9. ใช้ `void` กับ Promise เฉพาะกรณีตั้งใจไม่รอและมีผู้จัดการ failure แล้ว; mutation ที่ต้องแจ้งผลต้อง `await`
10. หลีกเลี่ยง disable lint แบบกว้าง ถ้าต้องยกเว้น dependency ของ effect ให้อธิบายเหตุผลและตรวจไม่ให้ล้าง draft ระหว่างผู้ใช้พิมพ์

<a id="06-data-flow"></a>
## 6. เส้นทางข้อมูลและ state

```text
Page / Feature component
  → thunk หรือ page handler
  → frontend service → apiClient
  → Nest controller → service → Prisma/select → PostgreSQL
  ← API envelope ← mapper/response model
  ← service unwrap data ← state update ← render
```

**ปัจจุบันมีสอง pattern ที่ใช้จริงใน reference:**

- Group permission ใช้ `groupPermissionSlice` + async thunk + selector และ hook สำหรับ lookups
- User management ใช้ `userService` จาก page และ local React state หลายส่วน ไม่ได้ใช้ demo `usersSlice` เป็น data source

แนวทางงานใหม่: state ที่หลายหน้าใช้/ต้อง cache ให้พิจารณา Redux ตาม group permission; draft, dialog open, search ของหน้าเดียวใช้ local state อย่าสร้างข้อมูลชุดเดียวสองแหล่งโดยไม่มีเหตุผล

### Async lifecycle

- แยก list status, detail status, lookup status และ `saving`
- สถานะ fetch ใช้ `idle | loading | succeeded | failed`
- thunk ใช้ `rejectWithValue` คืนข้อความ; page ใช้ `await dispatch(...).unwrap()` เพื่อเข้า `catch` เมื่อ reject
- หลัง create/update/delete ต้อง update list/current/count หรือ refetch อย่างชัดเจน
- หน้า edit ล้าง current เมื่อออก และตรวจ `current.id` ตรง route ก่อนแสดง
- โหลด lookup อิสระพร้อมกันได้; form ที่ต้องใช้ catalog mapping ต้องรอข้อมูลครบก่อน `reset(toFormValues(...))`
- hook lookup ปัจจุบันโหลดเมื่อ `idle` ไม่ใช่ทุกครั้งที่เข้าเพจ ถ้าแก้ master data ต้องออกแบบ refresh/invalidation
- สำหรับ fetch ใน effect ของงานใหม่ให้จัดการผลลัพธ์เก่าที่กลับช้ากว่าการเปลี่ยน route/filter

### API client กลาง

`src/services/apiClient.ts` จัด base URL, JSON, query string, Bearer token, timeout, `ApiError` และ refresh เมื่อ 401 พร้อม retry หนึ่งครั้ง มี in-flight refresh ร่วมกันป้องกัน refresh ซ้อน

Backend client ใช้ `credentials: 'include'` การข้าม auth ใช้ `skipAuth` ของ request ไม่สร้าง refresh logic ซ้ำในแต่ละ service ค่า `ApiError.status` เป็น 0 สำหรับ network error และ 408 เมื่อ timeout ที่ wrapper จัดการ

<a id="07-api"></a>
## 7. API และ validation

### Response contract

```ts
interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  timestamp: string;
  data: T;
}

interface PagedResult<T> {
  items: T[];
  total_count: number;
}
```

Server ใช้ `ServiceResponse.ok`, `.created`, `.empty`, `.fail`; HTTP status ถูกกำหนดโดย controller/framework ไม่ใช่ชื่อ factory เพียงอย่างเดียว เช่น `.created()` ไม่ได้ตั้ง HTTP status เอง

ข้อยกเว้นที่ต้องเข้าใจ: client รองรับ HTTP 204 แต่การลบ group ปัจจุบันคืน envelope ที่ `data: null` ส่วนลบ user คืน user model; อย่าสมมติว่า DELETE ทุกตัวไม่มี response body

Error ถูกแปลงโดย `HttpExceptionFilter` เป็น envelope เดียวกัน Validation ที่มีหลาย error คืน `message: 'Validation failed'` และ `data: { errors: [...] }`; unexpected error คืน 500 โดยไม่เผยรายละเอียดภายในแก่ client

| HTTP status | การใช้งาน |
|---|---|
| 400 | DTO/reference ไม่ถูกต้อง |
| 401 | token/session ใช้ไม่ได้ |
| 403 | ข้อห้ามของ operation เช่นลบ system group |
| 404 | ไม่พบ resource |
| 409 | conflict เช่น username/email ซ้ำ |
| 429 | rate limit |
| 500 | error ที่ไม่คาดคิด |

### Pagination

`PaginationQueryDto`: `page` เริ่ม **0**, default 0; `page_size` default 25 ช่วง 1–200; `keyword`, `sort_field`, `sort_dir` โดย sort direction default `asc`

การมี field ใน DTO ไม่ได้แปลว่า endpoint ใช้ครบ: group list ปัจจุบัน sort แบบ `created_at desc`, `name asc` ตายตัว; user list คืน array ทั้งชุด แม้ client service รับ `PaginationQuery` ก็ไม่ได้แปลว่า backend ทำ pagination แล้ว

### Validation สองฝั่ง

- Frontend ช่วยผู้ใช้กรอกให้ถูกต้อง; backend ตรวจซ้ำเสมอ
- Global `ValidationPipe`: `whitelist: true`, `transform: true`, `forbidNonWhitelisted: true` จึงไม่ควรส่ง field ของ UI ปน payload
- DTO ใช้ `@IsUUID`, `@IsString`, `@IsNotEmpty`, `@IsOptional`, `@ValidateNested`, `@Type` ตาม shape
- Array UUID ใช้ validation ของสมาชิก และตรวจ unique เมื่อเป็น set — array ของ object ที่มี `id` optional (เช่น semesters) ตรวจ unique เฉพาะรายการที่มี id อย่านับ `undefined` เป็นค่าซ้ำ และตรวจก่อนเริ่มเขียนข้อมูล
- field ที่ contract เป็น date-only ใช้ `YYYY-MM-DD` เท่านั้น: `Matches` บังคับรูปแบบ + `IsDateString({ strict: true })` ตรวจวันมีอยู่จริง (ดู `IsDateOnly` ใน `semester-input.dto.ts`) ปฏิเสธ timestamp/timezone ด้วย 400 แทนการตัดทิ้ง จากนั้นจึงเทียบช่วงวันที่แบบ string ได้
- route ID ใช้ `ParseUUIDPipe` ตาม controller ตัวอย่าง
- DTO ตรวจ shape; service ตรวจ reference ที่มีจริง/active และความสัมพันธ์ เช่น department อยู่ใน faculty ที่ระบุ
- ใช้ `status_code` ใน input แล้ว `resolveStatusCodes` แปลงเป็น FK ไม่ hardcode UUID ของสถานะ
- `undefined`, `null`, `[]` มีความหมายต่างกัน ต้องระบุและทดสอบ ไม่ส่งแทนกันโดยอัตโนมัติ

<a id="08-permissions"></a>
## 8. permission-management แบบเจาะลึก

### Endpoint map

ทุก path ด้านล่างต่อหลัง `/api`:

| Method | Path | หน้าที่ |
|---|---|---|
| GET | `/user` | รายการ user แบบ array |
| GET | `/user/types` | user type catalog |
| GET / PUT / DELETE | `/user/:id` | ดู/แก้/soft delete |
| POST | `/user` | สร้าง user |
| POST | `/user/:id/reset-password` | สร้าง temporary password |
| PATCH | `/auth/:id/lock`, `/auth/:id/unlock` | lock/unlock ผ่าน auth module |
| GET / POST | `/group-permission` | list แบบแบ่งหน้า / create |
| GET | `/group-permission/available-menus` | menu tree พร้อม action catalog |
| GET | `/group-permission/me` | effective permissions ของผู้ใช้ปัจจุบัน |
| GET | `/group-permission/by-user/:userId` | effective permissions ของ user ที่ระบุ |
| GET / PUT / DELETE | `/group-permission/:id` | detail / update / soft delete |
| POST / PUT | `/group-permission/:id/users` | append / sync สมาชิก |
| POST / PUT | `/group-permission/:id/menus` | append / sync เมนูและ action |
| POST / PUT | `/group-permission/:id/scopes` | append / sync scope |

ใช้ path เอกพจน์ `group-permission` ตาม controller จริง ไม่ใช้ `group-permissions` ที่อาจพบใน comment เก่า

### Form group permission

แยก 4 section: `GroupInfoSection`, `MenuAccessSection`, `MembersSection`, `ScopeSection` ใช้ `SectionAccordion` ร่วมกัน โดย schema/default/handler/adapter อยู่ `groupPermissionForm.ts`

| Form state | Payload |
|---|---|
| `name`, `description` | trim ก่อนส่ง |
| `userIds` | `user_ids` |
| `types` | ไม่ส่ง เป็น shortcut เลือกคนตามประเภท |
| `permissions[menuId]` | `menus: [{ menu_id, menu_action_ids }]` |
| `allScope`, `facultyIds`, `departmentIds` | `scopes: [{ faculty_id, department_id }]` |
| ปุ่มบันทึก | `status_code: 'DRAFT'` |
| ปุ่มบันทึกและใช้งาน | `status_code: 'ACTIVE'` |

ระดับสิทธิ์ใน form เป็น `none | view | manage` โดย `view` เลือก action code VIEW แบบไม่สนตัวพิมพ์ และ `manage` เลือก action ทั้งหมดของ node จาก catalog ไม่ hardcode action UUID

การเลือก parent menu ใช้ leaf nodes และ backend จัด ancestors เพื่อแสดง tree คณะทั้งคณะถูกแตกเป็นคู่ faculty/department ตาม catalog ณ ตอนบันทึก คณะที่ไม่มี department ไม่มีคู่ให้บันทึก และ “ทุกคณะ” **ไม่ใช่ wildcard สำหรับคณะ/สาขาที่จะสร้างในอนาคต**

### ความหมายของ update

```json
{ "user_ids": [] }
```

ส่ง payload นี้ไป `PUT /group-permission/:id` หมายถึงล้างสมาชิก แต่คง menus/scopes ที่ไม่ส่งไว้ หากส่ง arrays มา จะ sync เป็นชุดใหม่; ถ้าไม่ส่งจะคงเดิม หน้า edit เต็มส่งทั้งชุด ส่วน dialog สมาชิกส่งเฉพาะ `user_ids`

Create/update group และความสัมพันธ์หลายชุดใช้ Prisma transaction ตรวจ references ก่อนเขียน มี audit ติดตาม operation การลบ group ใช้ `is_active: false` และปฏิเสธการลบ `is_system`

Effective permissions รวมจาก membership ที่ active และ group ที่ active พร้อม status code ACTIVE; DRAFT ไม่ควรให้สิทธิ์ใช้งาน อย่าสับสน `is_active` (การมีอยู่/soft delete) กับ business status ACTIVE/INACTIVE/DRAFT

### Permission ของหน้า

`MenuPermission` โหลด `/group-permission/me` แล้วสร้าง sidebar และตรวจ route ก่อน mount protected content; `usePagePermission()` ให้ `canView`, `canManage`, `isViewOnly`, `canAccess`

- MANAGE ให้ดูได้ด้วย; VIEW ให้ดูอย่างเดียว
- route `add` และ `edit` ต้อง manage
- action เพิ่ม/แก้/ลบ/จัดสมาชิก แสดงตาม `canManage`
- ไม่รู้ path หรือไม่มี matching permission จะไม่ให้สิทธิ์โดยอัตโนมัติ
- utility routes บางหน้า เช่น profile/support มี allowlist ใน `MenuPermission.tsx`
- เพิ่ม route ใหม่ต้องตรวจเมนู path, action, icon mapping และ route resolver ให้ตรงกัน

- component ที่ฝังข้อมูลของเมนูอื่น ให้ส่ง path ของเมนูนั้นเอง เช่น `usePagePermission('/form-management/templates')` ในหน้ารายละเอียดฟอร์ม (`form-management/forms/[id]`) — สิทธิ์ของหน้าที่ฝังอยู่ไม่ได้แปลว่ามีสิทธิ์ของ resource ที่ถูกแก้
- handler ที่ dispatch mutation เช็ก `canManage` ซ้ำอีกชั้น แม้ปุ่มจะถูกซ่อนแล้ว

**Server:** `JwtAuthGuard` ตรวจตัวตนและ session แต่ไม่ได้ตรวจ VIEW/MANAGE ต่อ endpoint การบังคับสิทธิ์ใช้ `MenuPermissionGuard` คู่กับ `@RequireMenuPermission(MENU_PATH.X, MENU_ACTION.MANAGE)` (`src/modules/authentication/auth/guards/menu-permission.guard.ts`) ซึ่งอ่าน effective permission จาก DB ด้วยเงื่อนไขเดียวกับ `/group-permission/me` (membership/กลุ่ม active และสถานะ ACTIVE; กลุ่ม DRAFT ไม่นับ; MANAGE ครอบคลุม VIEW) และตอบ 403 ก่อนเข้า service — ใช้แล้วใน mutation ของ academic-terms, faculties และ departments ส่วน controller ของ user/group ยังไม่ได้ใช้ ดังนั้นการซ่อนปุ่มไม่ใช่หลักฐานว่าป้องกัน API write ได้แล้ว เพิ่มเมนูใหม่ให้ใส่ path ใน `MENU_PATH` (`src/constants/permission.constant.ts`) ให้ตรงกับ `menus.path` และยังต้องตรวจ data scope ของ query เอง ไม่ถือว่าการบันทึก scope ทำให้ทุก query ถูกกรองให้อัตโนมัติ

### User management

ใช้ `src/services/userService.ts` (เอกพจน์) กับ `/user` ไม่ใช่ `usersService.ts` ซึ่งเรียก JSONPlaceholder

UserForm มี required name/username/email/user type/status และ password อย่างน้อย 8 ตัวเมื่อสร้าง; type ที่ UI อนุญาตคือ STUDENT, TEACHER, STAFF, ADMIN, ADVISOR และ status ACTIVE/INACTIVE โดยใช้ catalog ID จริง

Backend ตรวจ username/email ซ้ำในข้อมูล active, ตรวจ FK, hash password ก่อนเก็บ และไม่คืน hash ใน user response การ reset ส่ง `temporary_password` ในผลของ operation ตั้ง `must_change_password`, ล้าง failed attempts และ revoke session เดิม ห้ามนำ temporary password ไปเก็บใน log หรือ static example

<a id="09-colors"></a>
## 9. มาตรฐานสีและพื้นผิว

### Brand และ theme tokens

แหล่งค่าหลักคือ `src/config/theme.config.json` แล้ว map เป็น MUI ใน `src/theme/theme.ts`

| Token | Light | Dark |
|---|---|---|
| primary | `#6D28D9` | `#6D28D9` |
| secondary | `#7c3aed` | `#7c3aed` |
| background.default | `#f8fafc` | `#0b0f1a` |
| background.paper | `#ffffff` | `#111827` |
| text.primary | `#22223b` | `#f8fafc` |
| text.secondary | `#4a4e69` | `#94a3b8` |
| divider | `rgba(15,23,42,0.08)` | `rgba(148,163,184,0.14)` |

ใช้ `color: 'text.secondary'`, `bgcolor: 'background.paper'`, `borderColor: 'divider'` แทนสีขาว/ดำตายตัวของ content ทั่วไป และใช้ `alpha(theme.palette.primary.main, ...)` สำหรับ tint

### Accent ที่ใช้กับ action/status

| Token จาก `ACCENT` | Hex | ตัวอย่างจาก reference |
|---|---|---|
| green | `#16A34A` | บันทึก, ACTIVE |
| red | `#DC2626` | ยกเลิกฟอร์ม, destructive action |
| amber | `#D97706` | DRAFT, hover แก้ไข |
| blue | `#2563EB` | hover เพิ่มสมาชิก |
| gray | `#6B7280` | INACTIVE/สถานะที่ไม่รู้จัก |
| violet | `#7C3AED` | gradient header/accent |
| cyan | `#0891B2` | แยกประเภทข้อมูล |
| pink | `#DB2777` | แยกประเภทข้อมูล |
| indigo | `#4F46E5` | accent ของหัวข้อบางรูปแบบ |

สีที่มีเพิ่มเติมใน `ACCENT`: teal `#0F766E`, orange `#EA580C`, fuchsia `#C026D3`, lime `#65A30D`, slate `#64748B` มี pastel/muted/vibrant แยกให้ใช้ตามบริบท แต่ไม่เปลี่ยนชุดสีหน้าจัดการข้อมูลโดยไม่มีเหตุผล

`ACCENT.green` ไม่ใช่ token เดียวกับ MUI `success.main` และ alert ใช้ Tailwind emerald จึงอย่าอ้างว่าสี success ทุก component เป็น hex เดียวกัน ใช้ abstraction ให้ถูกบริบท

### Surface และ dark mode

- ใช้ `softCard` จาก `theme/surfaces.ts`: ไม่มี border, radius 1 MUI unit และ shadow แยก light/dark
- การ์ดกดได้ใช้ `softCardHover` ซึ่งยกขึ้น 2px ตอน hover; ไม่ใช้กับทุก card ที่กดไม่ได้
- MUI `shape.borderRadius` = 8; `sx={{ borderRadius: 1 }}` จึงเท่ากับ 8px, 2 เท่ากับ 16px
- MUI spacing ไม่ได้ override: `p: 2` = 16px, `spacing={3}` = 24px; ตัวเลข fontSize/height ที่ระบุใน component เป็น px ตาม property ไม่ใช่ spacing unit
- ใช้ `theme.applyStyles('dark', ...)` ตาม surface helper และทดสอบทั้งสองโหมด
- Alert primitives ใช้ CSS variables ใน `app/globals.css`; การแก้ MUI theme JSON เพียงจุดเดียวไม่ทำให้สี shadcn ทุกตัวเปลี่ยนตาม

<a id="10-typography"></a>
## 10. ฟอนต์ ขนาด และความหนา

UI ใช้ **Kanit** ผ่าน `next/font/google` ใน root layout (`--font-kanit`) รองรับไทย/Latin มี fallback Noto Sans Thai, Leelawadee UI, Roboto, Arial, sans-serif; monospace ใช้ Geist Mono

### ขนาดจาก theme.config.json

| Variant | rem | px เมื่อ root 16px |
|---|---:|---:|
| h1 | 2.5 | 40 |
| h2 | 2 | 32 |
| h3 | 1.75 | 28 |
| h4 | 1.5 | 24 |
| h5 | 1.25 | 20 |
| h6 | 1.125 | 18 |
| subtitle1 | 1 | 16 |
| subtitle2 | 0.875 | 14 |
| body1 / body2 | 1 | 16 |
| button | 0.875 | 14 |
| caption / overline | 0.75 | 12 |

`body2` โปรเจกต์นี้เป็น 16px ไม่ใช่ 14px และ `baseFontSize` = 16 ตัวเลขในตารางไม่แทนค่า override ของ component เช่น PageHeader เมื่อใช้ `wrapActions`

### น้ำหนักและการใช้จริง

| ตำแหน่ง | ค่าที่พบ |
|---|---|
| Button กลาง | 600, inherit font family |
| Chip กลาง | 600 |
| Alert title | `font-semibold` (600) |
| PageHeader title/eyebrow | 800 |
| label “ไม่บังคับ” | 400 |
| Typography variants ส่วนใหญ่ | JSON ไม่กำหนด weight; ใช้ MUI default/override ของ component |

Kanit ที่โหลดจริงมี **300, 400, 500, 600, 700** แต่ PageHeader ระบุ 800 อยู่ จึงไม่ควรกล่าวว่ามีไฟล์ Kanit 800 โหลดแล้ว งานใหม่ใช้ 400 สำหรับข้อความ, 500–600 สำหรับ label/เน้นเล็กน้อย, 600–700 สำหรับหัวข้อเมื่อจำเป็น; ถ้าจะทำ 800 ให้เป็นมาตรฐานจริงต้องปรับ font loading และตรวจภาพรวมก่อน

ใช้ `Typography variant` ก่อนกำหนด pixel เอง ข้อความรองใช้ `text.secondary`; ไม่ทำทุกข้อความเป็นตัวหนา PageHeader title ใช้ line-height 1.25 และ description 1.65 ส่วนตัวเลขตารางใช้ `fontVariantNumeric: 'tabular-nums'` ตามความเหมาะสม

<a id="11-buttons"></a>
## 11. ปุ่ม ไอคอน และ chip

### เลือก Button ให้ถูกตัว

| Import | ใช้ที่ไหน | API variant |
|---|---|---|
| `@/components/common/Button` default export | ปุ่มในหน้าธุรกิจ | solid, soft, outlined, smooth, ghost, link |
| `@/components/ui/button` named export | primitives ของ alert/dialog | คนละ API เช่น default, outline |
| MUI Button/IconButton | component ภายในหรือ icon action ตาม reference | เช่น contained, outlined; ไม่ใช่ common Button |

อย่าสลับ `outlined` ของ common กับ `outline` ของ ui หรือส่ง `variant="contained"` ให้ common Button

Common Button รับ native button props + `color`, `variant`, `size`, `startIcon`, `endIcon`, `loading`, `fullWidth`, `iconOnly` **ไม่ได้ประกาศ `sx` แบบ MUI Button** ถ้าต้องจัด layout ให้ห่อด้วย Box/Stack ค่า `color` ให้ส่งสีจริง เช่น `ACCENT.green` หรือ `theme.palette.primary.main` ไม่ส่ง palette path `success.main` เพราะภายในนำไปคำนวณ `alpha()`

| Size | สูง | Font | Icon | Padding X (spacing unit) | Radius (shape unit) |
|---|---:|---:|---:|---:|---:|
| sm | 32px | 13px | 16px | 1.5 | 1.25 |
| md (default) | 40px | 14px | 18px | 2 | 1.5 |
| lg | 48px | 15px | 20px | 2.75 | 1.75 |

น้ำหนัก 600, default variant solid, default color primary, default `type="button"` ถ้า submit HTML form ต้องใส่ `type="submit"` เอง `loading` แสดง spinner โดยคงความกว้าง ปิดการกด และใส่ `aria-busy`; disabled opacity 0.5 มี focus-visible outline

### สูตร action ตาม permission-management

| Action | รูปแบบ |
|---|---|
| เพิ่มรายการบน gradient header | solid สีขาว + AddIcon |
| กลับจากหน้า add/edit | soft สีขาว + ArrowBackIcon |
| ยกเลิกฟอร์มด้านล่าง | solid `ACCENT.red` + CloseIcon |
| บันทึก DRAFT กลุ่ม | outlined `ACCENT.green` + SaveOutlinedIcon |
| บันทึกและใช้งานกลุ่ม | solid `ACCENT.green` + CheckCircleOutlineIcon |
| บันทึก user | solid `ACCENT.green` |
| เพิ่มสมาชิกในตาราง | IconButton neutral; hover blue/tint 0.08 |
| แก้ไขในตาราง | IconButton neutral; hover amber/tint 0.08 |
| ลบในตาราง | IconButton neutral; hover error/tint สีแดง |

```tsx
import Button from '@/components/common/Button';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import { ACCENT } from '@/theme/accents';

// ใช้ภายใน component ที่มี saving และ handleSave
<Button
  variant="solid"
  color={ACCENT.green}
  startIcon={SaveOutlinedIcon}
  loading={saving}
  onClick={handleSave}
>
  บันทึก
</Button>
```

Reference หลายปุ่มใช้เพียง `disabled={saving}`; งานใหม่ควรใช้ `loading` เมื่อควรแสดงความคืบหน้าของปุ่ม ปุ่ม icon-only ต้องมีชื่อเข้าถึงได้ (`aria-label`) และ Tooltip ภาษาไทย ห้ามอาศัยสีหรือรูปไอคอนอย่างเดียว

### Chip

Common Chip default `soft`, `md`; รองรับ `outlined | soft | plain | solid | smooth` (`smooth` เป็น pill)

| Size | สูง | Font | Icon |
|---|---:|---:|---:|
| sm | 24px | 12px | 14px |
| md | 30px | 13px | 16px |

Status ในตารางกลุ่มใช้ `size="sm" variant="plain"`; ACTIVE สี green, DRAFT amber, INACTIVE/unknown gray และใช้ชื่อ status จาก API ประกอบเสมอ

<a id="12-alerts"></a>
## 12. Alert และพฤติกรรมโต้ตอบ

ใช้ `alert` จาก `@/components/alert/AlertProvider` ไม่สร้าง dialog ยืนยันใหม่ทุกหน้า และไม่ใช้ `window.alert/confirm` แทนระบบกลางสำหรับ interaction ปกติ

| API | ผลลัพธ์ |
|---|---|
| `alert.success/error/warning/info(title, text)` | Promise ของ `AlertResult` |
| `alert.confirm(title, text, options)` | **Promise<boolean>** |
| `alert.fire(options)` | Promise ของ `{ isConfirmed, isDismissed }` |

`confirm()` คืน boolean จึงห้าม destructure `{ isConfirmed }` จาก `confirm()`

### ความหมายของสีและ icon

| ประเภท | สี Tailwind | ใช้เมื่อ |
|---|---|---|
| success | emerald-600 | สำเร็จ/ยืนยันบันทึกตาม reference |
| error | red-600 | operation ไม่สำเร็จ |
| warning | amber-500 | ออกจาก draft/ข้อควรระวัง |
| info | sky-600 | ข้อมูลทั่วไป |
| question | primary | ยืนยันทั่วไป |
| danger: true | แดงทับสี icon/confirm button | ลบหรือ destructive action |

กล่อง alert ใช้ `max-w-xs sm:max-w-sm`, title `text-lg font-semibold`, icon วงกลม `size-14` และ glyph `size-7`, ปุ่ม `min-w-24`

ลำดับปุ่มปัจจุบัน: confirm ทั่วไป **ยกเลิกซ้าย → ยืนยันขวา**; danger **ยืนยันซ้าย → ยกเลิกขวา** ค่า label default เป็น OK/Cancel; งานใหม่ที่ต้องใช้ภาษาไทยให้ส่ง `confirmText`, `cancelText` ชัดเจน

### Flow บันทึกและลบ

```tsx
const confirmed = await alert.confirm(
  'ลบกลุ่มสิทธิ์',
  `ลบกลุ่ม “${group.name}”? สมาชิกจะไม่ได้รับสิทธิ์จากกลุ่มนี้อีก`,
  { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true },
);
if (!confirmed) return;

try {
  await dispatch(deleteGroupPermission(group.id)).unwrap();
  await alert.success('ลบแล้ว', 'ลบกลุ่มสิทธิ์เรียบร้อย');
} catch (error) {
  await alert.error('ลบไม่สำเร็จ', errorMessage(error));
}
```

ตัวอย่างเป็น handler fragment ภายใน component โดย import thunk, `alert`, `errorMessage` และมี `dispatch/group` อยู่แล้ว การบันทึกให้ validate ก่อน → confirm → request → success → กลับหน้ารายการ; failure ให้คงค่าฟอร์มไว้

### ออกจากฟอร์ม

ใช้ `confirmLeave(isDirty)` จาก `utils/confirmLeave.ts` คืน true เมื่อออกได้ แม้ `isDirty=false` ก็ยังถาม แต่เปลี่ยนข้อความจาก “ออกโดยไม่บันทึก” เป็น “ออกจากหน้านี้”

Dialog สมาชิกมีเงื่อนไขเฉพาะ: confirm เป็น “อยู่ต่อ” ส่วน cancel เป็น “ปิด” และ `dismissible: false` ดังนั้น boolean ไม่ได้แปลว่า “ปิดได้” ทุกบริบท อ่าน label/handler ให้ตรงกัน

AlertProvider เปิดได้ครั้งละหนึ่งรายการ การเปิดใหม่ resolve อันเดิมเป็น dismissed; อย่ายิงหลาย alert พร้อมกันด้วย `Promise.all` ใช้ `await` เรียงลำดับ การเรียก helper ออกจากหน้าไม่ได้แปลว่าป้องกัน browser refresh/back/ทุก navigation แล้ว หากฟีเจอร์ต้องครอบคลุมให้ตรวจ `useUnsavedDraftGuard` และทดสอบแยก

MUI inline `Alert` ใช้แสดงข้อผิดพลาด/ข้อมูลค้างในหน้า ส่วน global alert ใช้ข้อความที่ต้องตอบสนอง ไม่เอา modal error แทน field helper ทุกครั้งที่พิมพ์ผิด

<a id="13-layout"></a>
## 13. Layout ฟอร์ม และตาราง

### Page shell

- ใช้ AppLayout เดิม: drawer 260px, mini drawer 72px, header 64px; permanent drawer breakpoint `md`
- รายการหลักใช้ `<Stack spacing={3}>` → `PageHeader` → Card + filter/table
- Card ทั่วไป `sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}`
- Toolbar แนวตั้งที่ xs และแนวนอนที่ sm ใช้ gap 1.5 ตาม reference
- PageHeader default card gradient, radius 3 (24px), padding xs 2.5/sm 3.5; compact ลด padding และใช้ h5
- ใช้ description บอกวัตถุประสงค์และกรณี view-only; action หลักอยู่ header
- `wrapActions` ใช้เมื่อหลายปุ่มและต้องรองรับข้อความยาว; หลีกเลี่ยง width ตายตัวที่ทำให้ mobile ล้น

### Form

- แบ่งข้อมูลเป็น section ตามงาน ไม่ยัด business logic ลง reusable shell
- Group form ใช้ RHF + Zod `mode: 'onTouched'`; user form ปัจจุบัน controlled state + `isUserFormValid` ไม่ใช่ RHF ทุกหน้า
- Label อยู่บน input: `FormControl → FormLabel → OutlinedInput/Select → FormHelperText`
- Label สี text.primary, margin-bottom 0.75; required asterisk error.main
- Helper ใช้ `mx: 0`, `mt: 0.75`, `minHeight: 20` เพื่อไม่ให้ layout กระโดดเมื่อ error
- Description หลายบรรทัดใช้ `multiline minRows={3}`
- Controlled selection ผ่าน RHF ให้ส่ง `shouldDirty: true` เมื่อเปลี่ยน และ validate เมื่อเหมาะสม
- รอ detail + lookup ครบก่อนเติมค่า edit; ไม่ reset form ทุกครั้งที่ lookup object เปลี่ยน identity
- ปิด submit ระหว่าง saving และกัน handler ซ้ำสำหรับงานใหม่; ไม่ล้างค่าก่อน server สำเร็จ
- เพิ่ม `id/htmlFor`, error association และ accessible name ให้ field ใหม่ครบ

### DataTable

| ค่า default | ค่า |
|---|---|
| columnHeaderHeight | 56px; หน้ากลุ่ม override 64px |
| rowHeight | 72px |
| page size เริ่มต้น | 10 |
| options | 10, 25, 50 |
| row selection on click | ปิด |
| header background | primary alpha 0.08 |
| border ของ grid/cell/header/footer | ปิดตาม component |

ใช้ `DataTable<T>` + `GridColDef<T>` + `getRowId={(row) => row.id}` และ `orderColumn<T>()` เป็นลำดับตามแถวที่แสดง ไม่เอา UUID มาแสดงแทนเลขลำดับ

คอลัมน์ข้อความใช้ flex/minWidth; ตัวเลข/status/action จัดกึ่งกลางเมื่อเหมาะสม Actions ปิด sort/filter/column menu ให้ `noRowsLabel` ภาษาไทยเฉพาะฟีเจอร์และใช้ `—` กับข้อมูลว่างที่เหมาะสม

Filter ใช้ `FilterBar`, search state และ reset ที่ชัดเจน ต้องแยก client filtering กับ server filtering:

- หน้ากลุ่มโหลด page 0 ขนาด 200 แล้ว filter/paginate ใน client จึง **ไม่ใช่รายการครบเสมอเมื่อเกิน 200**
- งานที่ข้อมูลโตให้ทำ server pagination + rowCount + query/filter/sort ไปด้วยกัน ไม่ค้นเฉพาะ page ปัจจุบันโดยบอกผู้ใช้ว่าเป็นทั้งระบบ
- `theme/dataGrid.ts` เป็น style helper อีกตัว ไม่ควรสมมติว่ามีค่า default เหมือน wrapper DataTable ทุกประการ

### Loading, error, empty และ accessibility

ใช้ `loading.tsx` สำหรับ route loading และ `PageLoadingOverlay` สำหรับ request ภายในหน้า ทั้งสองแก้คนละช่วงเวลา; lookup failure ต้องมีข้อความ/ทางลองใหม่ ไม่ค้าง spinner ตลอด

แนวทางตรวจ UI ใหม่: keyboard ใช้งานได้, focus เห็นชัด, dialog มีชื่อ/description, ปุ่ม icon-only มี label, สีไม่ใช่สัญญาณเดียว, text ไทยไม่ถูกตัดจนเข้าใจไม่ได้, layout ที่จอแคบไม่ล้น และ light/dark อ่านได้ การใช้ component กลางไม่ใช่หลักฐานว่า accessibility ผ่านครบแล้ว

<a id="14-cross-cutting"></a>
## 14. Authentication เวลา และ audit

### Authentication/session

Client ใช้ `authSession`, `authStorage`, `AuthInitializer`, `AuthGuard` และ `apiClient` ร่วมกัน ปัจจุบัน session ถูก persist ใน cookie ที่ JavaScript อ่านได้ ไม่ใช่ localStorage ตาม README เก่า และไม่ใช่ HttpOnly cookie

Server `JwtStrategy` อ่าน Bearer header ตรวจผู้ใช้ active และ session ที่ไม่ถูก revoke/ไม่หมดอายุจาก `user_sessions` ข้อมูล lockout ปัจจุบันอยู่ใน DB ตาม auth config/service; อย่าอ้างว่า Valkey เป็นแหล่ง session หลักเพียงเพราะยังมี dependency

ใช้ lifecycle auth กลาง ห้ามเก็บ token ลง Redux state สำเนาใหม่/log หรือสร้าง token refresher ต่อ feature การเพิ่ม authorization ต้องตรวจ actor จาก server ไม่รับตัวตนผู้กระทำจาก body แล้วเชื่อทันที

### วันเวลา

Server ใช้ `nowLocal`, `toLocalTime`, `localAfterSeconds` ใน `src/common/time.util.ts` เพื่อรองรับคอลัมน์ timestamp without time zone ที่เก็บเวลาท้องถิ่น โดย helper อาศัย timezone ของ process

ในการเขียน/เทียบข้อมูลที่ใช้ convention นี้ให้ใช้ helper เดิม ไม่ปน Date UTC ปกติโดยไม่มีการแปลง Client มี `formatIsoDateTime` ที่คงส่วนวันเวลา ISO และหน้าผู้ใช้ตีความ locked_until แบบ +07:00 โดยเฉพาะ อย่า parse แล้วบวก timezone ซ้ำทุกกรณี

ถ้าจะเปลี่ยนเป็น UTC/timestamptz ต้องวางแผน migration ทั้งข้อมูลเดิม API และ UI ไม่ใช่เปลี่ยน helper ตัวเดียว

### Audit และข้อมูลอ่อนไหว

- Mutation ของ reference ใช้ `AuditLogService.track` และ `AUDIT_EVENT`/`AUDIT_ACTOR_TYPE`
- actor มาจาก `CurrentUser` และเขียน created_by/updated_by ตาม username ของผู้กระทำ
- รักษา transaction สำหรับข้อมูลที่ต้องสำเร็จพร้อมกัน; อย่าสรุปว่า audit กับทุก mutation อยู่ DB transaction เดียวกันโดยไม่ตรวจ implementation
- Password ต้อง hash ตาม helper/constant เดิม; select response ต้องไม่รวม hash
- Audit การ reset password ใช้ข้อความ `[RESET]` ไม่ใช่ plaintext
- ไม่ใส่ `.env` จริง, token, connection string หรือ password ในเอกสาร/PR/example

<a id="15-new-module"></a>
## 15. ขั้นตอนเพิ่มโมดูลใหม่

1. **ระบุ contract:** resource, field, state, role/action, data scope, validation, error และ pagination ให้ชัด
2. **ออกแบบ DB ตาม workflow ทีม:** ตาราง/FK/unique/soft delete/audit fields แล้ว introspect/generate; review schema diff
3. **Backend feature:** module/controller/service + dto/entity/select/mapper ตาม permission-management
4. **ตรวจ input/reference/permission:** DTO, UUID pipe, business checks, server authorization และ scope ของ query
5. **Mutation:** ใช้ transaction เมื่อหลายตารางต้องสำเร็จพร้อมกัน; actor/audit/soft delete ถูกต้อง
6. **API docs:** ใส่ ApiTags, ApiBearerAuth, response decorators และลงหมวด TAG_GROUPS ใน main.ts เมื่อเพิ่ม tag
7. **Client contract:** model/input type ให้ตรง response จริง แยก array กับ paged result
8. **Service:** เรียก apiClient และ unwrap envelope ไม่แทรก alert/router
9. **State:** เลือก Redux/shared hook หรือ local stateตามขอบเขต และแยก read/write status
10. **UI:** PageHeader, softCard, FilterBar, DataTable, form sections, Button, Chip และ alert กลาง
11. **Route/menu:** เพิ่ม page/loading/add/edit ตามความเหมาะสม ลงเมนูในระบบ catalog และจัด VIEW/MANAGE; ตรวจ path/icon mapping
12. **ตรวจจริง:** create/read/update/delete, cancel, draft, refresh, error, permission และ responsive/dark mode แล้วปรับ docs

### ตัวอย่าง service ของ feature ใหม่

ตัวอย่างนี้เป็นแม่แบบ ไม่ใช่ endpoint ที่มีอยู่แล้ว:

```ts
import { apiClient } from './apiClient';
import type { ApiEnvelope, PagedResult, PaginationQuery } from '@/models';

interface ExampleDto {
  id: string;
  name: string;
}

export async function list(
  query: PaginationQuery = {},
): Promise<PagedResult<ExampleDto>> {
  const response = await apiClient.get<ApiEnvelope<PagedResult<ExampleDto>>>(
    '/examples',
    { query: { ...query } },
  );
  return response.data;
}
```

Endpoint จริงต้องมี backend รองรับและ model อยู่ในตำแหน่งของ feature อย่าสร้าง pagination type เพียงฝั่ง client แล้วถือว่า server รองรับ

<a id="16-checklist"></a>
## 16. ตรวจงานและส่งต่อ

### คำสั่งที่มีจริง

Frontend:

```powershell
npm run lint
npm run typecheck
npm run build
```

Backend:

```powershell
npm run prisma:generate
npm run build
# read-only lint; script npm run lint ของ server ใส่ --fix
npx eslint "{src,apps,libs}/**/*.ts"
```

`npm run format` และ `npm run lint` ฝั่ง server แก้ไฟล์ได้ ต้อง review diff หลังรัน ไม่พบ test script ใน package.json ของทั้งสอง repo; README ระบุ tests อยู่ repo แยก จึงไม่อ้างว่า `npm test` ใช้ได้ทันที ขอข้อมูล test repo/environment จากทีมและรัน suite ที่เกี่ยวข้องก่อนส่งงานจริง

### Functional checklist

- [ ] create/edit โหลด lookup และ validate ครบ; payload ไม่ปน field UI
- [ ] cancel confirmation ทำถูกทั้งยืนยัน ยกเลิก Escape และ backdrop
- [ ] บันทึกสำเร็จอัปเดตหน้ารายการ; failure ยังเก็บ draft ไว้
- [ ] กดซ้ำระหว่าง request ไม่เกิด mutation ซ้ำ
- [ ] empty/error/loading แยกกัน และลองใหม่ได้
- [ ] UUID ผิด, resource ไม่พบ, FK ไม่ถูก, duplicate และ inactive มีผลตาม contract
- [ ] `[]` ล้าง relation และ omitted field คงค่าเดิมตามที่ออกแบบ
- [ ] ทดสอบ user ไม่มีสิทธิ์, VIEW, MANAGE ทั้ง UI และเรียก API โดยตรง
- [ ] กลุ่ม DRAFT ไม่เพิ่ม effective permission; ACTIVE ทำงานตาม membership
- [ ] ทดสอบ data scope ข้ามคณะ/สาขา ไม่ใช่แค่เมนู
- [ ] ข้อมูลเกินหนึ่งหน้า/เกิน 200 ไม่หายจาก search โดยไม่แจ้ง
- [ ] audit มี actor ถูกต้อง ไม่มี password/token
- [ ] expiration/session refresh และ timezone ไม่คลาดเคลื่อน

### UI checklist

- [ ] ปุ่ม สี ลำดับ action และ label ตรงมาตรฐาน reference
- [ ] ใช้ token/component กลาง ไม่มีสี/ขนาดใหม่ที่ซ้ำหน้าที่เดิม
- [ ] title/body/helper มีลำดับความสำคัญ ไม่หนาทุกจุด
- [ ] จอแคบและข้อความไทยยาวไม่ทำให้ปุ่ม/ฟอร์มล้น
- [ ] light/dark, hover/focus/disabled/loading/selected อ่านได้
- [ ] label, error text และ keyboard focus ครบ

### ส่งมอบงาน

PR ควรบอกปัญหา พฤติกรรมใหม่ API/DB ที่เปลี่ยน และผลตรวจจริง ระบุข้อจำกัดตามจริง ไม่เขียนว่า “ทดสอบแล้ว” หากแค่อ่านโค้ด หลีกเลี่ยงรวม formatting ทั้ง repo กับ functional change เล็ก ๆ และอย่าทับงานที่มีอยู่ใน working tree ของคนอื่น

<a id="17-caveats"></a>
## 17. ข้อแตกต่างที่ต้องรู้ก่อนคัดลอก

| สิ่งที่พบ | สิ่งที่คนพัฒนาต่อต้องทำความเข้าใจ |
|---|---|
| README client อ้าง src/shared และ static menu config | source ปัจจุบันแยก components/services/redux และ sidebar ใช้ API permissions |
| README บางส่วนอธิบาย demo auth/localStorage | ตรวจ authSession/authStorage/strategy ปัจจุบันซึ่งเป็น API + cookies + DB session |
| `usersService.ts`/`usersSlice.ts` เป็นตัวอย่าง | user management จริงใช้ `userService.ts` |
| Group list ดึงสูงสุด 200 แถวครั้งเดียว | อย่าคัดลอกไปหน้าที่ต้องค้นทั้งฐานข้อมูลจำนวนมาก |
| DTO มี sort fields แต่ service sort ตายตัว | ตรวจ implementation จริงก่อนออกแบบ header sort/server query |
| Comment/DTO บอก system group แก้ไม่ได้ | update ปัจจุบันไม่ได้ตรวจ is_system แบบ remove; UI/comment ไม่ใช่ข้อบังคับ server |
| Controller มี JwtAuthGuard | ไม่เท่ากับตรวจ VIEW/MANAGE ต่อ operation — ต้องมี `MenuPermissionGuard` + `@RequireMenuPermission` ด้วย |
| มี scopes ในกลุ่ม | ต้องมี query enforcement ใน resource ปลายทางด้วย |
| PageHeader ระบุ weight 800 | font loader มีถึง 700; ต้องตัดสินใจให้ตรงก่อนเปลี่ยนมาตรฐาน typography |
| theme JSON กับ Tailwind CSS อยู่คนละชุด | แก้ branding ต้องตรวจ alert primitives ด้วย |
| UI ภาษาไทย แต่ defaultLocale = en | root lang ยังเป็น en; หากปรับภาษาให้ตรวจ config/formatting/accessibility พร้อมกัน |
| มี `data/` และ backend บางโมดูลเป็น stub | ประเมินความพร้อมแต่ละโมดูลจาก service/controller จริง ไม่จากหน้าตา |

รายการนี้ไม่เปลี่ยนสถานะที่เจ้าของโครงการกำหนดให้ permission-management เป็น reference แต่ช่วยแยก pattern ที่ควรนำไปใช้กับพฤติกรรมเฉพาะและข้อจำกัดที่ไม่ควรขยายต่อโดยไม่ตรวจ

<a id="18-reference"></a>
## 18. แผนที่ไฟล์อ้างอิงและลำดับอ่าน

Path ฝั่ง client ด้านล่างเริ่มจาก root ของ `peak-client`; path ฝั่ง server เริ่มจาก root ของ `peak-server` เพื่อให้นำเอกสารไปใช้บนเครื่องอื่นได้

| ต้องการรู้เรื่อง | ไฟล์ |
|---|---|
| เครื่องมือ/คำสั่ง | ทั้งสอง repo: `package.json`, lockfile, Dockerfile |
| App config | client: `src/config/index.ts`, `app.config.json`, `layout.config.json` |
| Theme/font | client: `src/config/theme.config.json`, `src/theme/theme.ts`, `src/app/layout.tsx` |
| พื้นผิว/สี | client: `src/theme/surfaces.ts`, `accents.ts` |
| UI reference | client: `src/components/common/{Button,Chip,PageHeader,DataTable,FilterBar,PageLoadingOverlay}.tsx` |
| Alert | client: `src/components/alert/AlertProvider.tsx`, `src/components/ui/`, `src/app/globals.css` |
| หน้า reference | client: `src/app/(protected)/permission-management/` |
| Form group | client: `src/components/group-permission/groupPermissionForm.ts`, `sections/` |
| Form user | client: `src/components/user/UserForm.tsx` |
| Group state | client: `src/redux/slices/groupPermissionSlice.ts`, `src/hooks/useGroupPermissionLookups.ts` |
| API contracts | client: `src/models/{api,groupPermission,user}.model.ts` |
| API access | client: `src/services/{apiClient,groupPermissionService,userService}.ts` |
| Page access | client: `src/components/layout/{MenuPermission,PagePermission}.tsx`, `menuPermissionAccess.ts` |
| Session | client: `src/lib/{authSession,authStorage,cookies}.ts` |
| Bootstrap/validation | server: `src/main.ts`, `src/app.module.ts`, `src/config/` |
| Reference backend | server: `src/modules/permission-management/{user,group-permission}/` |
| Response/pagination | server: `src/response/`, `src/common/dto/pagination.dto.ts` |
| Auth | server: `src/modules/authentication/auth/` |
| DB/time | server: `prisma/schema.prisma`, `src/database/prisma.service.ts`, `src/common/time.util.ts` |
| Audit | server: `src/modules/activity-logs/audit-log/`, `src/constants/audit-event.constant.ts` |

ลำดับอ่านแนะนำ: config/provider → group list → group add/edit → form adapter → thunk/service/model → backend controller/DTO → service/select/mapper → permission/session → common UI และ theme แล้วลองไล่การบันทึกหนึ่งครั้งตั้งแต่ปุ่มจนถึง DB และกลับมา render ผล

เมื่อแก้ contract, shared component, theme token หรือ workflow ให้ปรับเอกสารนี้ในงานเดียวกัน พร้อมอัปเดตวันที่ตรวจสอบและข้อจำกัดที่เปลี่ยนไป
