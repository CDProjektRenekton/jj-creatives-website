// The studio's real work, from "JJC Portfolio.pdf". Each piece plays or opens in-page from where it lives
// (Google Drive or YouTube) or from the site itself; thumbnails are hosted on the site (public/assets/img/work/<slug>.webp).
// media: [label, source] where source is 'd:<Drive file id>' or 'y:<YouTube id>'. The first is the main piece.
// A picture with no source lives on the site: public/assets/img/work/full/<slug>.webp, then <slug>-2.webp, -3… for
// its other versions. `unit` names the parts on the tile ("8 versions"); the default is "parts".
// groups set the filters on the Work page; `featured` pieces lead the gallery and appear on Home.

export const groups = ['Commissions', 'Brand films', 'Documentary & news', 'Campus', 'Logo reveals', 'Logos', 'Drawings', '3D', 'Graphic design'];

export const works = [
  // ---------- commissions: weddings, birthdays, events ----------
  { slug: 'psse-sde', title: 'PSSE Same-Day Edit', client: 'Philippine Society of Sanitary Engineers, Inc.', group: 'Commissions', kind: 'video', note: 'A same-day edit for the society’s event.', media: [['Same-Day Edit', 'd:12HXbdnqZHk-UnwswUI3EDnz0whxfLa2A']] },
  { slug: 'rj-jodi', title: 'RJ & Jodi: Growing Up', client: 'Wedding commission', group: 'Commissions', kind: 'video', note: 'A growing-up AVP for the couple’s wedding.', media: [['Growing Up AVP', 'd:1oJo7CAJz6oQGi7OdBfRGTxdtktzbt0rX']] },
  { slug: 'aya-vince', title: 'Aya & Vince: Growing Up', client: 'Wedding commission', group: 'Commissions', kind: 'video', note: 'A growing-up AVP for the couple’s wedding.', media: [['Growing Up AVP', 'd:1tjeB6YIBdt8KtWY0XrrVTiTUSuStQp0x']] },
  { slug: 'sam-jop', title: 'Sam & Jop: Growing Up', client: 'Wedding commission', group: 'Commissions', kind: 'video', note: 'A growing-up AVP for the couple’s wedding.', media: [['Growing Up AVP', 'd:1XMpegtPy-jlFK2J97sqdgEMuxx5KmMRR']] },
  { slug: 'larra-rem', title: 'Larra & Rem: Growing Up', client: 'Wedding commission', group: 'Commissions', kind: 'video', note: 'A growing-up AVP for the couple’s wedding.', media: [['Growing Up AVP', 'd:1kXntGy2c8KuXcpeBU1A6tzPIKX7F5qwD']] },
  { slug: 'rico-bambi', title: 'Rico & Bambi: Growing Up', client: 'Wedding commission', group: 'Commissions', kind: 'video', note: 'A growing-up AVP for the couple’s wedding.', media: [['Growing Up AVP', 'd:1thQl81h3fwFMmcf2COcr-nHXbiwjcEft']] },
  { slug: 'bon-ramos-60', title: 'Bon Ramos’s 60th', client: 'Birthday commission', group: 'Commissions', kind: 'video', note: 'Sixty years in one AVP, for the birthday celebration.', media: [['60th Birthday AVP', 'd:14Z9IMvczV_QaPwfWCSj75_710DYzJf8U']] },
  { slug: 'mannette-razon-60', title: 'Mannette Razon’s 60th', client: 'Birthday commission', group: 'Commissions', kind: 'video', note: 'Sixty years in one AVP, for the birthday celebration.', media: [['60th Birthday AVP', 'd:1QtHXYPosx2ImzLXk8fcC1vcHpbdFxX0w']] },

  // ---------- brand films: Ondoggo ----------
  { slug: 'ondoggo-commercial', title: 'Ondoggo Commercial', client: 'Ondoggo', group: 'Brand films', kind: 'video', featured: true, note: 'The commercial for Ondoggo’s all-in-one leash.', media: [['Commercial', 'd:1JvpLD_xKF1ppwOKFl_wizpcnjRbGZH2M']] },
  { slug: 'ondoggo-teaser', title: 'Ondoggo Brand Teaser', client: 'Ondoggo', group: 'Brand films', kind: 'video', note: 'The brand’s teaser.', media: [['Brand Teaser', 'd:1FwBQkek8XwjPqNVfoyMDvV7eKIdBiLtH']] },
  { slug: 'ondoggo-demo', title: 'Ondoggo Product Demo', client: 'Ondoggo', group: 'Brand films', kind: 'video', note: 'The leash, demonstrated.', media: [['Product Demo', 'd:1SQV5k-8bx5ifsJu5rFDYjsG0QV3iOvNp']] },
  { slug: 'ondoggo-uptc-sde', title: 'Ondoggo at the UPTC Bazaar', client: 'Ondoggo', group: 'Brand films', kind: 'video', note: 'A same-day edit from the brand’s bazaar stall.', media: [['Same-Day Edit', 'd:1GQTqyt_OC0hd8KKsRxDnzhg9SE5RvHdx']] },

  // ---------- documentary and news: The GUIDON, Rappler ----------
  { slug: 'wps-documentary', title: 'Kalboro: The West Philippine Sea', client: 'The GUIDON', group: 'Documentary & news', kind: 'video', featured: true, note: 'A documentary on the fishermen entangled in the West Philippine Sea dispute.', media: [['Full documentary', 'y:QGsWWyvv5N8'], ['Teaser', 'd:1MR4OWhx9n5xcamsTW3u9zagBXMV4LuuB']] },
  { slug: 'foreword-2025', title: 'Foreword 2025', client: 'The GUIDON, in partnership with Rappler', group: 'Documentary & news', kind: 'video', featured: true, note: 'Interviews with senatorial candidates for the 2025 elections, made with Rappler.', media: [['Interview 1', 'y:HQ3uAlg_Fzg'], ['Interview 2', 'y:JH_aZH-Jl7U'], ['Interview 3', 'y:ZRvfsDjj8Fg'], ['Interview 4', 'y:2SH0ueds4CE'], ['Interview 5', 'y:I2E4QavHqg0'], ['Interview 6', 'y:KsRTRSBbS3k']] },
  { slug: 'vep', title: 'Voters Education Project', client: 'The GUIDON', group: 'Documentary & news', kind: 'video', note: 'A three-part series on voter education.', media: [['Episode 1', 'd:18HNjpdlzYoaa8q42vVqAgs9uI9XohACl'], ['Episode 2', 'd:1EIIDedm55RcQm_cms9AYdDhpEa_R8wyi'], ['Episode 3', 'd:1QUD_XKaEmD0mPDk6uXaS-mHOu_YRgT96']] },
  { slug: 'edsa-2024', title: 'EDSA Special 2024', client: 'The GUIDON', group: 'Documentary & news', kind: 'video', note: 'A special on the anniversary of EDSA.', media: [['EDSA Special', 'd:1Y_ykPfAO4glE86DpUkt17Zpyd8hAncI5']] },
  { slug: 'martial-law-52', title: 'Martial Law @ 52', client: 'The GUIDON', group: 'Documentary & news', kind: 'video', note: 'An interview marking 52 years since the declaration of Martial Law.', media: [['Interview', 'd:1hGgrCCKEVbqSuuOKtr4X5aNTt8JgO_Vy']] },
  { slug: 'guidon-95', title: 'The GUIDON at 95', client: 'The GUIDON', group: 'Documentary & news', kind: 'video', note: 'An anniversary AVP for the paper’s 95th year.', media: [['95th Anniversary AVP', 'd:1d7AlyUhttgtQKj3I_3VDatWIg5OF8oao']] },
  { slug: 'film-room-bea-de-leon', title: 'The Film Room: Bea De Leon', client: 'The GUIDON', group: 'Documentary & news', kind: 'video', note: 'A teaser for the sports feature.', media: [['Teaser', 'd:1vwe_Ki1kpo1-cDJTJ4jYmYIiIKn0zbO0']] },
  { slug: 'guidon-tiktok', title: 'The GUIDON on TikTok', client: 'The GUIDON', group: 'Documentary & news', kind: 'video', note: 'The teaser that launched the paper’s TikTok.', media: [['Launch teaser', 'd:1KoKIOSNvzlPGrcluBtA5oYsXFoIiWKOL']] },
  { slug: 'recweek-2024', title: 'Ateneo RecWeek 2024', client: 'The GUIDON', group: 'Documentary & news', kind: 'video', note: 'A recruitment-week teaser.', media: [['Teaser', 'd:1g0eoO2FFogYb38DalktwMLCBxE0aMamC']] },

  // ---------- campus ----------
  { slug: 'uaap-87-primers', title: 'Ateneo UAAP Season 87 Primers', client: 'Ateneo de Manila University', group: 'Campus', kind: 'video', note: 'Season primers for both semesters of UAAP Season 87.', media: [['1st Semester', 'd:1izP8Zvb9qnGoIvSrhR4w2w8DlOl4az6h'], ['2nd Semester', 'd:1TeAp2422bSTscJDgQox2-0x7CHNmYNkA']] },
  { slug: 'athletes-night-2024', title: 'Ateneo Athletes’ Night 2024', client: 'Ateneo de Manila University', group: 'Campus', kind: 'video', note: 'The night’s AVP and the nominees reel.', media: [['Athletes’ Night', 'd:1MGt6I8k623nOEVVwOyFYG6ZVmzGyFiOV'], ['Nominees', 'd:1mO9u8DVZXAlakVYAA1lEjT-71eBm-kJ-']] },
  { slug: 'cheer-rally-2024', title: 'Ateneo Cheer Rally 2024', client: 'Ateneo de Manila University', group: 'Campus', kind: 'video', note: 'The AVP for the 2024 cheer rally.', media: [['Cheer Rally', 'd:1YfoP5AChYpEhl72o3-Q7X4XQnr50LFvL']] },
  { slug: 'vantage-vibe-check', title: 'Vantage Vibe Check with the O-Hosts', client: 'Ateneo de Manila University', group: 'Campus', kind: 'video', note: 'A segment with the orientation hosts.', media: [['Vibe Check', 'd:1gh2wdMjLx4uSvY700M7WVzI5CtqC6jMC']] },
  { slug: 'sinsayan', title: 'Sinsayan Cycle 4', client: 'Tagpuan Ateneo', group: 'Campus', kind: 'video', note: 'Oras na Tahimik: the AVP for the fourth cycle.', media: [['Sinsayan AVP', 'd:1mHq51BQYYHCwCRpCitk4qDD3i5sMQD0A']] },
  { slug: 'salikhabi', title: 'SalikHabi', client: 'Tagpuan Ateneo', group: 'Campus', kind: 'video', note: 'An AVP for Tagpuan Ateneo.', media: [['SalikHabi AVP', 'd:1wqB--AfMt4x8BDHLwaBmXIpE6dBeBlPf']] },
  { slug: 'up-sigma-rho', title: 'UP Sigma Rho', client: 'University of the Philippines Diliman', group: 'Campus', kind: 'video', note: 'An organization AVP.', media: [['Organization AVP', 'd:1oBHXfUmKHq4qJfAuKz7kQAI83yIqobjZ']] },

  // ---------- logo reveals and motion graphics ----------
  { slug: 'film-room-reveal', title: 'The Film Room', client: 'The GUIDON', group: 'Logo reveals', kind: 'video', featured: true, note: 'A logo reveal and two player cards for the sports show.', media: [['Logo reveal', 'd:1nXsEKtMjK5wnlp4_PpQlj_ZNDjam4yig'], ['Player card: BDL', 'd:1SwbqWxOZfWS0Zh-X_hdYLXfMratklMc-'], ['Player card: Denden', 'd:10VCzpciHuWH_pQcc5vIEAHlO9Crrp8si']] },
  { slug: 'wps-reveal', title: 'WPS Logo Reveal', client: 'The GUIDON', group: 'Logo reveals', kind: 'video', note: 'The title reveal for the West Philippine Sea documentary.', media: [['Logo reveal', 'd:127V4q-UQtY5pTgkntWdJgWgKeSF6YB6u']] },
  { slug: 'almighty-matcha', title: 'Almighty Matcha', client: 'Almighty Matcha', group: 'Logo reveals', kind: 'video', note: 'Two reveals for one brand: a cartoon one and a modern one.', media: [['Cartoon reveal', 'd:1TNedWN_gPZ5bWi4ECSMVG6jMNrX2abBp'], ['Modern reveal', 'd:1I0JtnnsRwxWnXfxGM-vUDIMGVl1GYKjg']] },
  { slug: 'jacobs-reveal', title: 'Jacob’s Logo Reveal', client: 'Jacob’s', group: 'Logo reveals', kind: 'video', note: 'A logo reveal.', media: [['Logo reveal', 'd:1SzIur2SLOmPj830TkdjWsPUmX2iwDb64']] },
  { slug: 'quian-tam-screen', title: 'Quian & Tam Wedding Screen', client: 'Wedding commission', group: 'Logo reveals', kind: 'video', note: 'Motion graphics for the wedding screen.', media: [['Wedding screen', 'd:1X5e2DJJxcax_L2fVc-FQeBQXt0sQRaJL']] },

  // ---------- drawings ----------
  { slug: 'labrador-portrait', title: 'Labrador Portrait', client: 'Drawing', group: 'Drawings', kind: 'image', note: 'A portrait of a Labrador.', media: [['Labrador Portrait', 'd:1ACA4oZKYeFWPEkyRAOP6YydzAiJppEYS']] },
  { slug: 'medieval-dragon', title: 'Medieval Dragon', client: 'Drawing', group: 'Drawings', kind: 'image', featured: true, note: 'A dragon, drawn in a medieval style.', media: [['Medieval Dragon', 'd:1TrqlU_vNm_VG0g7H-AZyG51kwS0OXn4k']] },
  { slug: 'realistic-buffalo', title: 'Realistic Buffalo', client: 'Drawing', group: 'Drawings', kind: 'image', note: 'A realistic drawing of a water buffalo.', media: [['Realistic Buffalo', 'd:1xgfjt4h4tzUGzrmSQUjn_8yDJcICyQDW']] },
  { slug: 'retro-duck', title: 'Retro Duck', client: 'Drawing', group: 'Drawings', kind: 'image', note: 'A duck in a retro cartoon style.', media: [['Retro Duck', 'd:1wt3mr_LCoGDRKMXfIDuXYurbnaiLFhPu']] },
  { slug: 'donald-duck', title: 'Donald Duck', client: 'Fan drawing', group: 'Drawings', kind: 'image', note: 'A fan drawing.', media: [['Donald Duck', 'd:1pOsXy7DPDigacJD_-I2x_Q1okJ_VlNnZ']] },
  { slug: 'bw-portrait', title: 'Black & White Portrait', client: 'Drawing', group: 'Drawings', kind: 'image', note: 'A portrait in black and white.', media: [['Black & White Portrait', 'd:1hGjEBXKjw8AsnRQ4ESgH1-sSYuYlP_PI']] },

  // ---------- graphic design: posters, infographics, mockups, templates ----------
  { slug: 'sustainable-development-poster', title: 'Sustainable Development Poster', client: 'Poster', group: 'Graphic design', kind: 'pdf', note: 'A poster on sustainable development.', media: [['Poster', 'd:1eaPoy2SQnd7dkPSmJgHwaesSxpEWEbHs']] },
  { slug: 'arch-eng-infographic', title: 'Architectural & Engineering Strategies', client: 'Infographic', group: 'Graphic design', kind: 'pdf', note: 'An infographic on architectural and engineering strategies.', media: [['Infographic', 'd:1nxtdGKr390coP9W6LR8NLW7H1L4grEHa']] },
  { slug: 'infographic-mockup', title: 'Infographic Mockup', client: 'Mockup', group: 'Graphic design', kind: 'image', note: 'An infographic, set in a mockup.', media: [['Infographic Mockup', 'd:1q32gqpH8KTutTJv9VLoU0VQtLAKD28Fq']] },
  { slug: 'product-mockup', title: 'Product Mockup', client: 'Mockup', group: 'Graphic design', kind: 'image', note: 'A product design, presented in a mockup.', media: [['Product Mockup', 'd:16zp3lI35fqRCHsCXgc6bGI4LjvV0-lO-']] },
  { slug: 'stream-offline-banner', title: 'Stream Offline Banner', client: 'Template', group: 'Graphic design', kind: 'image', note: 'An e-sports banner template: the screen a stream shows while it is offline, with places for the logo and the channel’s handles.', media: [['Offline Banner']] },

  // ---------- logos: the case studies first, then the rest of the marks ----------
  { slug: 'logo-pinguin', title: 'Pinguin', client: 'Logo', group: 'Logos', kind: 'image', logo: true, note: 'A lower-case wordmark whose two i’s are penguins.', media: [['Pinguin Logo', 'd:1ZY9lFKCIe8rPk8H8FUEvcKbaHy4dTLA1']] },
  { slug: 'logo-ag-studio', title: 'AG Studio', client: 'Logo', group: 'Logos', kind: 'image', logo: true, note: 'An A and a G in one squared stroke, woven inside an app-icon square.', media: [['AG Studio Logo', 'd:16wQgQ_cD9O_u9qqm231tKP8QCxG-Cbab']] },
  { slug: 'logo-phoenix-vrar', title: 'Phoenix VR/AR', client: 'Logo', group: 'Logos', kind: 'image', logo: true, note: 'A phoenix drawn as one sweep of fire, for a VR and AR lab.', media: [['Phoenix VRAR Logo', 'd:1W_ers-09fIln8nybFU0yk7EF0PC5sPgj']] },
  { slug: 'logo-rc-zenith', title: 'RC Zenith', client: 'Logo', group: 'Logos', kind: 'image', logo: true, note: 'The initials R and C written as one gesture through a sphere.', media: [['RC Zenith Logo', 'd:1Pg-ciyNvmSD_kWSm7U1UIpufJIEKkefF']] },
  { slug: 'logo-spectre', title: 'SPECTRE', client: 'Logo', group: 'Logos', kind: 'image', logo: true, note: 'A spectre built from layered ribbons, for a web development studio.', media: [['SPECTRE Logo', 'd:1BKa5yKah1myVZdo5I0fu7qbytZVFFl7r']] },
  { slug: 'logo-tampai', title: 'Tampai', client: 'Logo', group: 'Logos', kind: 'image', logo: true, note: 'The name shaped into a round form, held between red chopsticks.', media: [['Tampai Logo', 'd:11iYqOUC13GAElKUEDLgkOqI5myQK0dlb']] },
  { slug: 'logo-arky', title: 'ARKY', client: 'Logo', group: 'Logos', kind: 'image', logo: true, note: 'A port services mark whose anchor ends in a whale’s tail.', media: [['ARKY Logo', 'd:1qI3dBw_vyMto8KdPkRdKaOW5N2rUVX9Z']] },
  { slug: 'logo-ykra', title: 'YKRA', client: 'Logo', group: 'Logos', kind: 'image', logo: true, note: 'A Y folded from one continuous band.', media: [['YKRA Logo', 'd:10HInqxE4QKykh_72DSGW4M3cYSKAwPqi']] },
  { slug: 'create-unlocked', title: 'Create Unlocked', client: 'Logo', group: 'Logos', kind: 'image', note: 'A cube opened at one corner, with the name on its face.', media: [['Create Unlocked Logo']] },
  { slug: 'ideal-worx', title: 'Ideal Worx', client: 'Logo', group: 'Logos', kind: 'image', unit: 'versions', note: 'Four directions for one brand, each in two colourways: a lens, a monogram, an eye and a pixelated X.', media: [['Lens, blue'], ['Lens, spectrum'], ['Monogram, on black'], ['Monogram, on white'], ['Eye, green'], ['Eye, magenta'], ['Pixel X, gold'], ['Pixel X, red']] },
  { slug: 'origami-bird', title: 'Origami Bird', client: 'Logo', group: 'Logos', kind: 'image', note: 'A bird folded from flat planes of colour.', media: [['Origami Bird Logo']] },
  { slug: 'freight-marks', title: 'Freight Logo Concepts', client: 'Logo', group: 'Logos', kind: 'image', unit: 'concepts', note: 'Three marks for a freight business, each carrying the same striped load: a truck, a map pin and a flatbed.', media: [['Truck'], ['Map pin'], ['Flatbed']] },
  { slug: 'jl-brands', title: 'JL Brand Family', client: 'Logo', group: 'Logos', kind: 'image', unit: 'marks', note: 'One JL monogram for five businesses, each crowned with its own sign: a key, a sprout, a hammer, a steering wheel and a rooster.', media: [['Apartments'], ['Luntiang Hardin'], ['Construction Supplies'], ['Transport'], ['Peruvian Gamefowl'], ['Peruvian Gamefowl, on black']] },
  { slug: 'dragon-gaming', title: 'Dragon Gaming Mascot', client: 'Logo', group: 'Logos', kind: 'image', note: 'An e-sports mascot: a dragon’s head in a shield, over the word GAMING.', media: [['Dragon Gaming Mascot']] },
  { slug: 'ro-tubig', title: 'RO TUBIG', client: 'Logo', group: 'Logos', kind: 'image', unit: 'versions', note: 'Seals for RO TUBIG, Towards Unity and Betterment in Government: three takes, and its wave mark set in a gear.', media: [['Bloom'], ['Figures'], ['Waves'], ['Gear']] },
  { slug: 'move-mwss-ro', title: 'MOVE MWSS RO Chapter', client: 'Logo', group: 'Logos', kind: 'image', unit: 'colourways', note: 'A seal for the MWSS RO chapter of MOVE, Men Opposed to Violence Against Women Everywhere, in two colourways.', media: [['Orange'], ['Spectrum']] },
  { slug: 'eagle-emblem', title: 'Eagle Emblem', client: 'Logo', group: 'Logos', kind: 'image', note: 'An eagle spreads its wings over a gold shield, in a ring of blue and red set with stars.', media: [['Eagle Emblem']] },
  { slug: 'team-pusit', title: 'Team Pusit', client: 'Logo', group: 'Logos', kind: 'image', note: 'A squid, pusit in Filipino, rising between two prongs over the team’s name.', media: [['Team Pusit Logo']] },
  { slug: 'high-noon-studios', title: 'High Noon Studios', client: 'Logo', group: 'Logos', kind: 'image', note: 'A cowboy hat tipped over the name, on desert orange.', media: [['High Noon Studios Logo']] },
  { slug: 'xeno', title: 'XENO', client: 'Logo', group: 'Logos', kind: 'image', note: 'A sharp X in teal, over the name in squared letters.', media: [['XENO Logo']] },

  // ---------- 3D: sculpted in ZBrush, rendered in KeyShot ----------
  { slug: 'armoured-trooper', title: 'Armoured Trooper', client: '3D', group: '3D', kind: 'image', unit: 'renders', note: 'An armoured soldier sculpted in ZBrush and rendered in KeyShot: the finished scene, the raw render and a close-up.', media: [['Finished scene'], ['Raw render'], ['Close-up']] },
  { slug: 'mclaren-render', title: 'McLaren Render', client: '3D', group: '3D', kind: 'image', note: 'A black McLaren roadster with orange accents, in a dark studio.', media: [['McLaren Render']] },
];

/** where a source opens and embeds */
export const mediaUrl = (src) => (src.startsWith('y:') ? `https://www.youtube.com/watch?v=${src.slice(2)}` : `https://drive.google.com/file/d/${src.slice(2)}/view`);
export const embedUrl = (src) => (src.startsWith('y:') ? `https://www.youtube-nocookie.com/embed/${src.slice(2)}?autoplay=1&rel=0&modestbranding=1` : `https://drive.google.com/file/d/${src.slice(2)}/preview`);
