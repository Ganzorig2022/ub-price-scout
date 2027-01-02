# УБ Үнэ Тандагч

Facebook зарын текст, нийтэд нээлттэй холбоос эсвэл дэлгэцийн зургаас бараа болон зарын үнийг ялгаж, Улаанбаатарын онлайн дэлгүүрүүдийн үнэтэй харьцуулах Монгол веб апп.

## Гол боломжууд

- Facebook зарын текстээс барааны нэр, үзүүлэлт, үнийг автоматаар ялгана.
- Нийтэд нээлттэй Facebook холбоосын metadata-г аюулгүй, хязгаартай байдлаар уншихыг оролдоно.
- Дэлгэцийн зургийн текст танилт нь хөтөч дотор `mon` + `eng` хэлээр ажиллана; зураг сервер рүү илгээхгүй.
- Ялгасан мэдээллийг хэрэглэгч шалгаж, засварласны дараа л дэлгүүрүүдээс хайна.
- 17 эх сурвалжийг зэрэг шалгана — дэлгүүр бүрийг өөрийнх нь бодит өгөгдлийн замаар уншина (`lib/sources/`):
  - **Cody платформ** (iTStore, PC Mall, TurboTech, Next Electronics, Gadget.mn, CityMall Computer) — дэлгүүрийн хуудас өөрөө ашигладаг нийтэд нээлттэй `guest` Elasticsearch хайлт.
  - **Zochil платформ** (SEGU, BedRock) — `/search?name=` хуудасны `__NEXT_DATA__`.
  - **WooCommerce Store API** (x86, uTech, NewTech, CorePC) — нийтэд нээлттэй JSON.
  - Одоохондоо холбогдоогүй дэлгүүрүүд, мэдэгдэж буй алдаанууд → [`docs/sources-backlog.md`](docs/sources-backlog.md).
  - **Best Computers** — хайлтын цонхны JSON autocomplete. **iPick**, **PC-Mall.mn** — серверээс ирсэн HTML/stream.
  - **Arina**, **Unegui** — мэдэгдэж буй өгөгдлийн зам байхгүй; ихэвчлэн «уншигдаагүй»/«хаалттай» гэж шударгаар тэмдэглэнэ, холбоос нь нээлттэй.
- Дэлгүүр бүрийн бодит хариултаас авсан fixture дээр parser-ийн тест ажиллана (`npm run test:unit`). Дэлгүүр хуудсаа өөрчилбөл тухайн тест улаан болно.
- Яг ижил болон төстэй барааг тусад нь харуулж, бодит үнийн хүрээ болон дүгнэлт гаргана.
- Барааны identity token давхцаагүй бол `2`, `Pro`, үнэ зэрэг ерөнхий token-оор хуурамч match үүсгэхгүй.
- Хайлтад ороогүй хувилбар (`Pro`, `FE`, `Ti`, `Plus` …) гарчигт байвал «яг ижил» гэж тооцохгүй; дагалдах хэрэгсэл (наалт, гэр, цэнэглэгч) гарчиг эсвэл холбоосоор нь хасагдана; дунджаас 60%-иас илүү хямд «яг ижил» бараа сэжигтэй гэж төстэй рүү шилжинэ.
- Богиносгосон хайлтын хувилбараар олсон ч гэсэн барааг хэрэглэгчийн бүтэн хайлттай харьцуулж дүгнэнэ.
- JavaScript каталогийг уншиж чадаагүй тохиолдлыг “бараа байхгүй” гэж буруу дүгнэхгүй.
- BedRock болон бусад баталгаажсан худалдааны хуудсын Facebook хайлтыг тусдаа, баталгаажаагүй lead хэлбэрээр нээнэ; эдгээрийг үнийн дундажт оруулахгүй.
- PWA болгон суулгасны дараа Facebook-ийн Share цэснээс текст, холбоосыг шууд Үнэ Тандагч руу дамжуулна.
- D1-д share хийх боломжтой тайлан хадгална.
- **Бараа харьцуулах**: хайлтын үр дүнгээс 2-4 барааг тэмдэглэж, эсвэл нэрээр нь хайж нэмээд нэг дэлгэц дээр зэрэгцүүлж харна (`/compare?id=…`). Холбоосыг нь хуваалцаж, өөр төхөөрөмж дээр нээж болно.
  - Үнийн хүрээ, дэлгүүрүүд, дэлгэц, RAM, багтаамж, процессорыг харуулна. Зарах боломжтой дэлгүүр түрүүлж гарна.
  - Хадгалсан жагсаалтын iPad, iPhone, Galaxy S, MacBook бүрийг зурж харуулна. Нэг харьцуулалтын бүх зураг нэг масштабтай, өнгө нь төрлийг заана: шар = энгийн, цэнхэр = Air ба S25 Edge, ягаан = Pro, Ultra, iPhone Duo, улаан = жижиг эсвэл хямд загвар. Хуучин холбоос ч мөн адил нээгдэнэ.
  - Бүгдэд: гарсан хугацаа, дэлгэцийн төрөл ба нягтрал, порт, түгжээ тайлах арга, системийн хувилбар. iPad: Apple Pencil. Утас: камер, батарей, жин, усны хамгаалалт. MacBook: батарейн хугацаа, жин, CPU / GPU цөм, сэнс. iPad-ын жин зөвхөн өөр төрлийн бараатай харьцуулахад гарна.
  - Эдгээр мэдээлэл `lib/spec-lists/` дахь `ipad-details.ts`, `iphone-details.ts`, `galaxy-s-details.ts`, `macbook-details.ts` файлд бий. iPadOS, iOS, Android, macOS-ийн шинэ хувилбар гарахад тухайн файлын `NEWEST_OS`, `DETAILS_CHECKED` болон шинэ хувилбарыг авах загвар бүрийн хувилбарыг шинэчилнэ.
  - Үзүүлэлтийг эхлээд хадгалсан жагсаалтаас (`lib/spec-lists/`: iPad, iPhone, Galaxy S, MacBook), байхгүй бол дэлгүүрийн гарчиг, хариунаас авна. Мэдэгдэхгүй утгыг таамаглахгүй.
  - Зарим iPad-ын 2-р гар үнийг огноотой нь тусад нь харуулна (`lib/used-prices/`).
  - Нэр нь эхний 12 үсгээрээ ижил бол доор нь ялгах мөр (багтаамж, үнэ гэх мэт) гарна.
- **Facebook группийн 2-р гар зар**: хэрэглэгч өөрийн нэвтэрсэн хөтчөөс bookmarklet дарж, дэлгэц дээр харагдаж буй постуудыг апп руу илгээнэ (`lib/facebook-collect.ts`). Постын текст серверт хадгалагдахгүй; ижил барааны 2-р гар үнийн хүрээг дэлгүүрийн дундажаас тусад нь харуулна.
- Цагийн хязгаар хэрэглэгч тус бүрээр (IP-ийн давсалсан hash) + сайтын нийт дээд хязгаар (`lib/rate-limit.ts`): хайлт 20/цаг/хэрэглэгч, 400/цаг нийт; харьцуулалт хадгалах 30/цаг/хэрэглэгч, 600/цаг нийт.

## Facebook-ийн хязгаарлалт

Bookmarklet (`lib/facebook-collect.ts` дахь `BOOKMARKLET_SOURCE`) зөвхөн `facebook.com` дээр, хэрэглэгч дарах бүрд л ажиллана. Facebook-ийн хуудасны хамгаалалт гадны скрипт болон `fetch` дуудлагыг хаадаг тул энгийн form POST-оор `/share` руу илгээнэ; холбоосоос tracking параметрүүдийг хаяж зөвхөн постын id-г үлдээнэ. Автомат цуглуулалт нь Facebook-ийн үйлчилгээний нөхцөлд харшилж болзошгүй тул хэрэглэгч өөрийн account-ийн эрсдэлийг өөрөө хариуцна.


Facebook нэвтрэлт шаардсан, хаалттай group/Marketplace эсвэл автомат хандалтыг хаасан постыг серверээс баталгаатай унших боломжгүй. Facebook lead товч нь хайлтыг хэрэглэгчийн нэвтэрсэн төхөөрөмж дээр нээхээс биш үр дүнг scrape хийсэн гэсэн үг биш. Ийм үед Share ашиглах, зарын текстийг хуулж тавих эсвэл дэлгэцийн зургаас текст таниулна. Апп Facebook-ийн хамгаалалтыг тойрч гарахгүй.

## Privacy

- Дэлгэцийн зураг төхөөрөмжөөс гарахгүй.
- Бүтэн зарын текст D1-д хадгалагдахгүй.
- Тайланд зөвхөн баталгаажуулсан барааны query, үнэ болон цэвэрлэсэн Facebook холбоос хадгалагдана.
- Facebook URL fetch нь зөвхөн тогтсон Facebook host, HTTPS, стандарт port, дахин шалгагдсан redirect, 1MB response cap, 6 секундийн timeout ашиглана.

## Local development

Node.js `>=22.13.0` шаардлагатай.

```bash
npm ci
npm run dev
npm run lint
npx tsc --noEmit
npm test
```

Тайлан, харьцуулалт хадгалагдахын тулд локал D1-д хүснэгтүүдийг нэг удаа үүсгэнэ. Wrangler-ийн тохиргоо build-ээс гардаг тул эхлээд `D1_DATABASE_ID`-гүй build хийнэ:

```bash
npm run build
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_huge_grey_gargoyle.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_past_psynapse.sql
```

Дараа нь `npm run dev` эдгээр хүснэгтийг ашиглана. Build хийсэн хувилбарыг ижил өгөгдөлтэй ажиллуулах бол (`npm run start`-д D1 байхгүй тул `/api/scan`, `/api/compare` 500 алдаа өгнө):

```bash
npx wrangler dev --config dist/server/wrangler.json --persist-to .wrangler/state
```

`npm test` нь production build үүсгээд SSR, intake extraction, URL boundary, persistence болон scanner registry-г шалгана. `npm run test:unit` нь build-гүйгээр зөвхөн эх сурвалжийн parser-уудыг шалгана.

## Deployment

Апп Vinext/Cloudflare Workers, D1, Drizzle ашиглана. Хоёр зам:

**Өөрийн Cloudflare account (одоогийн live зам).** D1 database нэг удаа үүсгээд migrations-ийг гараар ажиллуулна, дараа нь build-ийн үед database id-г өгч deploy хийнэ:

```bash
npx wrangler d1 create ub-price-scout
npx wrangler d1 execute ub-price-scout --remote --file drizzle/0000_huge_grey_gargoyle.sql
npx wrangler d1 execute ub-price-scout --remote --file drizzle/0001_past_psynapse.sql
D1_DATABASE_ID=<id> D1_DATABASE_NAME=ub-price-scout npm run build
npx wrangler deploy
```

IP-ийн hash-ийн давсыг нууцлахын тулд `LIMIT_SALT` secret-ийг нэг удаа тавина. Тавиагүй бол энэ repo-д ил байгаа анхны утга ашиглагдана:

```bash
openssl rand -hex 32 | npx wrangler secret put LIMIT_SALT --name ub-price-scout
```

**OpenAI Sites (хуучин зам).** `.openai/hosting.json` дахь project болон D1 binding-г өөрчлөхгүйгээр `sites` remote руу push хийнэ; database id-г Sites control plane өөрөө тавина.
