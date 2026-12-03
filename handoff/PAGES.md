# Tarmac Motors: pages in this package

3 December 2026. 11 pages plus the design system page, dark theme, desktop and phone. Open `site/` from any static server (see HANDOFF.md).

## Approved design (approved by the client 3 December 2026)

| Page | File |
|---|---|
| Home | `index.html` |
| Inventory (SRP) | `inventory.html` |
| Vehicle (VDP) | `vehicle.html?car=…` |

On phones the Inventory page keeps the keyword search open; Year, Make, Model and Sort fold under a **View search filters** button (a number on it shows how many filters are set). From 768px everything is shown as before.

The client asked for one change on approval: the VDP CARFAX block is now a **"Contact us for CARFAX"** button. It opens the Ask About This Car drawer with a CARFAX request already written. There is no public report link.

## Built after approval, on the approved design system

The client approved the design and asked for the remaining pages. Every page uses the components and tokens of the approved pages; nothing new was drawn. Photos are the client's own (the Dropbox folder "Tarmac Motors Website Assets").

| Page | File | What it is |
|---|---|---|
| About Us | `about.html` | Full-screen head (1958 Cadillac fin). The lead line is the client's TikTok bio. The paragraph under it is **simulated** from the brief (the client gave no About copy). Four short cards, then address and hours. |
| Sell Your Car | `sell-your-car.html` | Full-screen head (BMW E38). "How it Works" steps 01–03 beside the full offer form: year, make, model, trim, mileage, transmission, condition, VIN, sell or trade, photos, name, phone, email, message. Then "Trade It In". Step lines are **simulated** from the form (no timings or promises). |
| Services | `services.html` | Full-screen head: a detailing studio scene (**AI-generated** placeholder, as before on the home page). Ceramic Coating, Paint Protection Film and Custom Wraps. The client subcontracts them, so the page says "through our partner shop"; no prices are shown. Each card's "Ask for a Quote" opens the drawer with that service ticked. The one-line descriptions are **simulated**. Then a request form. |
| Car Storage | `car-storage.html` | Full-screen head (Porsche 914 at a pyramid-roof house; its licence plate was removed by a small AI edit of that area only). Request form. The duration choices are **simulated**: confirm what the client offers. |
| Contact | `contact.html` | Address, phone, hours (**simulated**), social links, message form. |

## Legal and utility pages

| Page | File | Source |
|---|---|---|
| Privacy Policy | `privacy-policy.html` | AAN master template (aanmaster2026.aandemo.com/privacy-policy/), "Our dealership" replaced with Tarmac Motors. No effective date: the dealer sets it. |
| Terms and Conditions | `terms-and-conditions.html` | The AAN demo has no terms page, so this is Superior Motors' text (also an AAN site), with Tarmac Motors and tarmacmotorsokc.com put in. |
| Sitemap | `sitemap.html` | All pages, every car in the inventory (filled from the data), legal pages. |

All three are in the footer's bottom row. **Privacy Policy and Terms and Conditions are samples only: the client fills in their own text.**

## Reference only

| Page | File | What it is |
|---|---|---|
| Design system | `design-system.html` | Tokens, type, components and rules, drawn by the site's own CSS. Not linked from the site, `noindex`. |

## Navigation

Header, phone menu and footer, in page order: **Inventory, About Us, Sell Your Car, Services, Car Storage, Contact**, plus the phone number (405) 237-9363. On the home page each link also lights up when its section is in view.

Links that leave the site: Google Maps directions, Instagram (@tarmacmotors, handle assumed to match TikTok: confirm), TikTok (@tarmacmotors).

## Notes for development

- No financing anywhere on the site (the dealer does none); the VDP offers Sell Your Car in its place.
- Forms show their "sent" state and send nothing (HANDOFF.md, "Not part of this handoff").
- The inventory is 10 **sample** cars with placeholder photos and listing text from other dealers. It is replaced by the live feed.
- Screenshots of every page and the key states are in `reference/`.
