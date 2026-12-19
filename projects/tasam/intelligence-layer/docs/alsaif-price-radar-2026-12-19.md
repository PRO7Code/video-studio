# Price radar: first real reading for Al Saif Gallery (السيف غاليري)

- Source: Google Shopping, Saudi Arabia (location 2682, language ar), via the DataForSEO Merchant API.
- Captured: 2026-12-19, 03:31 UTC (06:31 KSA).
- Queries (5): قلاية هوائية فيليبس · ثلاجة سامسونج · طقم قدور تيفال · ماكينة قهوة ديلونجي · مكنسة كهربائية فيليبس. 200 listings returned in total.
- Cost: 5 × $0.002 = $0.01.
- Every price below is copied from the returned listing. Nothing is estimated.
- Rule for this list: only the **exact same model code** counts as the same product.

## Confirmed: same model, Al Saif priced higher (used in the video)

| Product | Model | Competitor | Competitor price | Al Saif Gallery | Gap |
|---|---|---|---|---|---|
| Samsung fridge 13.7 ft / 388 L | RT38CG6420S9 | eXtra Stores | 2,509 SAR | 2,599 SAR | +90 SAR |
| Samsung fridge 585/588 L | RT58K7050SL | السبيعي للأجهزة الكهربائية | 3,570 SAR | 3,899 SAR | +329 SAR |

noon.com also lists RT38CG6420S9 at 2,599 SAR, the same price as Al Saif.

## Confirmed competitor facts (no Al Saif price involved)

- **Philips Series 2000 air fryer 6.2 L, NA230/00:** noon.com 402 SAR · eXtra 498 SAR. Same product (same Google catalog id).
- **Philips 2000 W connected XXL air fryer:** Amazon.sa seller 640 SAR. Old price 1,199. Google tag «سعر مخفَّض».
- **Samsung side-by-side 564 L, RS57DG4000M9:** eXtra 3,299 SAR. Google tag «سعر منخفض».

## Not used: needs checking on the Al Saif site first

- Al Saif's Google Shopping titles for several Philips air fryers carry a second product name at the end, for example «… NA230/00 - اسود - غلاية كهربائية فيليبس».
- This can mean a bundle or a feed-title quirk. Until it is checked on the product page, these Al Saif prices are **not compared**:
  - NA230/00 at 619 and 592.
  - NA350/09 at 925, against Alkhunaizan at 899.
- Al Saif lists NA460/00 four times at different prices: 1,159 · 1,159 · 1,087 · 1,060.2. Same caveat.
- The Al Saif store API (production.api.alsaifgallery.com) sits behind a WAF that blocked the request (HTTP 418). It was **not** worked around, in line with راصد's rule of public data only and no bypassing of protections.

## Caveats

- Google Shopping shows the price each seller feeds to Google at capture time. It can differ from the in-store or cart price, and it changes during the day.
- The search volumes in the video (brand and product) are Google Ads monthly averages; see `alsaif-market-data-2026-12.md`.
- The estimated "organic visits" (ETV) were removed from the video. They were estimates, and the brief is real numbers only.
