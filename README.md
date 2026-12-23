<div align="center">

<a href="https://rifatportfolio-beige.vercel.app"><img src=".github/readme/cover.svg" width="100%" alt="Rifayet Hossen, Shopify and full stack developer"></a>

My portfolio, built like a small shop: projects hang on a brass rail, services sit on a watch dial, and the contact form is a parcel label.

<a href="https://rifatportfolio-beige.vercel.app"><img src=".github/readme/visit.svg" width="250" alt="Visit the live site"></a>

[Projects](https://rifatportfolio-beige.vercel.app/projects) · [Services](https://rifatportfolio-beige.vercel.app/services) · [About](https://rifatportfolio-beige.vercel.app/about) · [Articles](https://rifatportfolio-beige.vercel.app/articles) · [Contact](https://rifatportfolio-beige.vercel.app/contact)

</div>

<img src=".github/readme/rail.svg" width="100%" alt="">

## See it move

<table>
<tr>
<td width="72%"><img src=".github/readme/demo.webp" width="100%" alt="The site on a computer: projects slide along the rail, then the dial turns through the services"></td>
<td width="28%"><img src=".github/readme/phone.webp" width="100%" alt="The site on a phone: each project hangs over the last one while you scroll"></td>
</tr>
<tr>
<td align="center">On a computer, projects slide along the rail</td>
<td align="center">On a phone, they stack as you scroll</td>
</tr>
</table>

## What I build

<a href="https://rifatportfolio-beige.vercel.app/services"><img src=".github/readme/services.svg" width="100%" alt="Custom web, Shopify store, Shopify theme, WordPress, Wix, Webflow, Framer and full stack development"></a>

<img src=".github/readme/rail.svg" width="100%" alt="">

## What is inside

| | |
| :-- | :-- |
| **Portfolio** | Projects with their own pages, services, process, experience, skills, testimonials, articles and FAQ, in a light and a dark theme |
| **Content** | Every text, image and setting comes from MongoDB and is edited in a private dashboard. A change is live on the next visit |
| **Contact** | A contact form, live chat and a newsletter |
| **Dashboard** | Messages, chat, visitor statistics, search settings and forms for all content |
| **Personal wallet** | A private money tracker with budgets, bills, loans, savings goals, month comparisons, and PDF and CSV downloads |

## How it works

**Fast.** Pages are built ahead of time and refreshed when content changes. Images are resized to WebP and cached for good. CSS arrives with the page, and heavy parts load only when they are needed.

**Alive.** One small loop writes the scroll position into CSS variables, and CSS does the rest. There is no animation framework. The silk behind the first screen is a WebGL shader that stops when you cannot see it.

**Headlines that fit.** They are set in [Anybody](https://fonts.google.com/specimen/Anybody), a font with adjustable width. The server works out the width that fills each line, so nothing jumps while the page loads.

**For everyone.** It works from 320 px phones to wide screens, with a keyboard, and without motion for visitors who ask their device for less of it.

## Built with

| Part | Tools |
| :-- | :-- |
| Framework | Next.js 16, React 19, TypeScript |
| Data | MongoDB, Mongoose |
| Design | Plain CSS, View Transitions, WebGL |
| Interaction | Lenis for smooth scrolling, Matter.js for the skills box |
| Images and icons | Sharp, Lucide |
| Hosting | Vercel |

## Where things are

```
src/
├─ app/(site)/     public pages, their styles and motion
├─ app/admin/      dashboard and wallet
├─ app/api/        server routes
├─ app/media/      resized images
├─ lib/            data loading, page content and helpers
├─ models/         MongoDB models
└─ fonts/          Anybody, with its license
```

## Run it yourself

You need Node.js 20.9 or newer and a MongoDB database.

```bash
git clone https://github.com/rifat3790/portfolio-Main.git
cd portfolio-Main
npm install
```

Create a file named `.env.local` in the project folder and give these names your own values:

| Name | What it is for |
| :-- | :-- |
| `MONGODB_URI` | Your database |
| `JWT_SECRET` | Signs sessions. Use a long random text |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Your dashboard login |
| `CRON_SECRET` | Protects the scheduled jobs. Use another long random text |

```bash
npm run dev
```

Then open `http://localhost:3000`. On Vercel, add the same names under Environment Variables. The build reads the database, so it needs them too.

> [!IMPORTANT]
> Never commit `.env.local` or paste its values into code, issues or screenshots. Git already ignores it here.

<img src=".github/readme/rail.svg" width="100%" alt="">

<div align="center">

**Have a store or a web app in mind?**

[Tell me about it](https://rifatportfolio-beige.vercel.app/contact)

Designed and built by [Rifayet Hossen](https://github.com/rifat3790). The Anybody font is used under the [Open Font License](src/fonts/OFL.txt).

</div>
