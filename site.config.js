/* ==========================================================================
   Site configuration — the ONLY file you need to edit for links, photos and notes.
   Anything left empty ('' or []) is simply not shown.
   Your own photos: drop them in photos/<chapter>/ and double-click update-photos.bat.
   A chapter folder with photos replaces that chapter's stand-ins below.
   ========================================================================== */
window.SITE = {
  email: 'midhun.7112k@gmail.com',        // personal: the big address in the footer
  workEmail: 'midhun@vyomic.space',       // work: the smaller line under it
  linkedin: 'https://www.linkedin.com/in/midhun-c137',
  company: 'https://www.vyomic.space',
  github: 'https://github.com/midhun-0001',
  instagram: [
    // each account gets its own tab in the Creative chapter's "Latest" box once it has one of:
    //   feed:  a JSON feed URL (behold.so: connect the account, create a feed, copy its "JSON feed" URL)
    //   embed: or the embed code of an Instagram widget (SociableKIT, Elfsight…)
    //   url:   or just the profile link, which shows a small card that opens it
    { name: 'mid fit', note: 'Tamil-English fitness content · anime & meme references', url: 'https://www.instagram.com/mid_.fit/', feed: 'https://feeds.behold.so/P3S1LBUa4Ag78BR8IdDT', embed: '' },
    { name: 'mid sidequests', note: '', url: 'https://www.instagram.com/mids_sidequests/', feed: 'https://feeds.behold.so/mEEnvSdUHLa9mtRUXtxC', embed: '' },
  ],
  /* latest posts, shown in the Creative chapter and refreshed on every visit.
     Each is a JSON feed URL from a feed service; the site reads it and shows the newest posts in its own style.
       Instagram feeds are set per account, in instagram[] above (instagramFeed still works for the first account).
       linkedinFeed:  a JSON Feed (jsonfeed.org) of your LinkedIn posts, e.g. from rss.app.
       linkedinEmbed: or, instead, paste the embed code a LinkedIn widget service gives you (SociableKIT, Elfsight…).
     Leave '' and that row is simply not shown. */
  feeds: {
    instagramFeed: '',
    linkedinFeed: '',
    // SociableKIT · LinkedIn Profile Posts widget (free plan), embed id 25735335
    linkedinEmbed: '<div class="sk-ww-linkedin-profile-post" data-embed-id="25735335"></div><script src="https://widgets.sociablekit.com/linkedin-profile-posts/widget.js" defer></script>',
    instagramCount: 4,
  },
  resume: '',           // e.g. 'midhun-k-resume.pdf' (put the file in this folder)

  photo: '',            // your portrait for the circle top-left, e.g. 'media/own/profile.jpg'

  /* chapter galleries: a photo stack appears beside each chapter's label and opens a carousel.
     Now: free stand-in photos from Wikimedia Commons (credit = stand-in, shown in the carousel).
     To use your own: put them in photos/<chapter>/ and run update-photos.bat (no editing here needed). */
  galleries: {
    // 01 About
    about: [
      { src: 'media/stock/g-about-1.webp', mid: 'media/stock/g-about-1-m.webp', thumb: 'media/stock/g-about-1-s.webp', alt: 'Loyola-ICAM College of Engineering and Technology, Chennai', credit: 'Praveen rijal · CC BY-SA 4.0' },
      { src: 'media/stock/g-about-2.webp', mid: 'media/stock/g-about-2-m.webp', thumb: 'media/stock/g-about-2-s.webp', alt: 'Chennai skyline from St. Thomas Mount', credit: 'Karthikeyan321 · CC BY 4.0' },
      { src: 'media/stock/g-about-3.webp', mid: 'media/stock/g-about-3-m.webp', thumb: 'media/stock/g-about-3-s.webp', alt: 'A mechanical engineering workshop', credit: 'Hilda Raphael · CC0' },
    ],
    // 02 Drone shows
    drones: [
      { src: 'media/stock/g-drones-1.webp', mid: 'media/stock/g-drones-1-m.webp', thumb: 'media/stock/g-drones-1-s.webp', alt: 'A drone light show over a mountain town', credit: 'Hannah Clover · CC BY 4.0' },
      { src: 'media/stock/g-drones-2.webp', mid: 'media/stock/g-drones-2-m.webp', thumb: 'media/stock/g-drones-2-s.webp', alt: 'Drones drawing a stag above a city at night', credit: 'Envagyokabela · CC BY-SA 4.0' },
      { src: 'media/stock/g-drones-3.webp', mid: 'media/stock/g-drones-3-m.webp', thumb: 'media/stock/g-drones-3-s.webp', alt: '500 drones lifting off together', credit: 'Geoscan Group · CC BY-SA 4.0' },
      { src: 'media/stock/g-drones-4.webp', mid: 'media/stock/g-drones-4-m.webp', thumb: 'media/stock/g-drones-4-s.webp', alt: 'A quadcopter in flight', credit: 'Project Kei · CC BY-SA 4.0' },
      { src: 'media/stock/g-drones-5.webp', mid: 'media/stock/g-drones-5-m.webp', thumb: 'media/stock/g-drones-5-s.webp', alt: 'A quadcopter prototype on a bench', credit: 'Syced · CC0' },
    ],
    // 03 VyomIC
    vyomic: [
      { src: 'media/stock/g-vyomic-1.webp', mid: 'media/stock/g-vyomic-1-m.webp', thumb: 'media/stock/g-vyomic-1-s.webp', alt: 'PSLV lifting off from Sriharikota', credit: 'Indian Space Research Organisation · GODL-India' },
      { src: 'media/stock/g-vyomic-2.webp', mid: 'media/stock/g-vyomic-2-m.webp', thumb: 'media/stock/g-vyomic-2-s.webp', alt: 'PSLV climbing on its exhaust plume', credit: 'Indian Space Research Organisation · GODL-India' },
      { src: 'media/stock/g-vyomic-3.webp', mid: 'media/stock/g-vyomic-3-m.webp', thumb: 'media/stock/g-vyomic-3-s.webp', alt: 'PSLV on the launch pad', credit: 'Indian Space Research Organisation · GODL-India' },
      { src: 'media/stock/g-vyomic-4.webp', mid: 'media/stock/g-vyomic-4-m.webp', thumb: 'media/stock/g-vyomic-4-s.webp', alt: 'A PSLV model at the HAL Museum, Bengaluru', credit: 'Ank Kumar · CC BY-SA 4.0' },
      { src: 'media/stock/g-vyomic-5.webp', mid: 'media/stock/g-vyomic-5-m.webp', thumb: 'media/stock/g-vyomic-5-s.webp', alt: 'Bengaluru skyline', credit: 'Kushagra140 · CC BY-SA 4.0' },
    ],
    // 04 Constellations
    constellation: [
      { src: 'media/stock/g-constellation-1.webp', mid: 'media/stock/g-constellation-1-m.webp', thumb: 'media/stock/g-constellation-1-s.webp', alt: 'Satellites of a low-Earth-orbit constellation', credit: 'NOIRLab/NSF/AURA/P. Marenfeld · CC BY 4.0' },
      { src: 'media/stock/g-constellation-2.webp', mid: 'media/stock/g-constellation-2-m.webp', thumb: 'media/stock/g-constellation-2-s.webp', alt: 'A train of Starlink satellites crossing the night sky', credit: 'Joey Zanotti · CC BY 4.0' },
      { src: 'media/stock/g-constellation-3.webp', mid: 'media/stock/g-constellation-3-m.webp', thumb: 'media/stock/g-constellation-3-s.webp', alt: 'Starlink satellites over Tübingen town hall', credit: 'Dktue · CC0' },
      { src: 'media/stock/g-constellation-4.webp', mid: 'media/stock/g-constellation-4-m.webp', thumb: 'media/stock/g-constellation-4-s.webp', alt: 'A GPS Block IIIA satellite', credit: 'U.S. Air Force · Public domain' },
      { src: 'media/stock/g-constellation-5.webp', mid: 'media/stock/g-constellation-5-m.webp', thumb: 'media/stock/g-constellation-5-s.webp', alt: 'A GPS Block IIF satellite in orbit', credit: 'NASA · Public domain' },
    ],
    // 04 At work (ITU, vendors, the ground segment, AIT)
    regulation: [
      { src: 'media/stock/g-regulation-1.webp', mid: 'media/stock/g-regulation-1-m.webp', thumb: 'media/stock/g-regulation-1-s.webp', alt: 'ITU headquarters, Geneva', credit: 'ITU/I. Wood · CC BY 2.0' },
      { src: 'media/stock/g-regulation-2.webp', mid: 'media/stock/g-regulation-2-m.webp', thumb: 'media/stock/g-regulation-2-s.webp', alt: 'The ITU tower, Geneva', credit: 'ITU Pictures · CC BY 2.0' },
      { src: 'media/stock/g-regulation-3.webp', mid: 'media/stock/g-regulation-3-m.webp', thumb: 'media/stock/g-regulation-3-s.webp', alt: 'ITU buildings, Geneva', credit: 'MHM55 · CC BY-SA 4.0' },
      { src: 'media/stock/g-regulation-4.webp', mid: 'media/stock/g-regulation-4-m.webp', thumb: 'media/stock/g-regulation-4-s.webp', alt: 'Satellite downlink antennas', credit: 'Hugh Mason · CC BY-SA 4.0' },
      { src: 'media/stock/f134309329.webp', alt: 'Antennas at Awarua Satellite Ground Station', credit: 'Satopsnz · CC BY-SA 4.0' },
      { src: 'media/stock/f18557613.webp', alt: 'Satellite ground station GARS O’Higgins', credit: 'DLR · CC BY 3.0 DE' },
      { src: 'media/stock/f110369016.webp', alt: 'A spacecraft in a clean room during integration', credit: 'NASA · Public domain' },
      { src: 'media/stock/f78959000.webp', alt: 'Mission Operations Control Room during Apollo 9', credit: 'NASA · Public domain' },
      { src: 'media/stock/f15942935.webp', alt: 'The International Space Station', credit: 'NASA · Public domain' },
    ],
    // 07 Interests
    interests: [
      { src: 'media/stock/g-interests-1.webp', mid: 'media/stock/g-interests-1-m.webp', thumb: 'media/stock/g-interests-1-s.webp', alt: 'A GNSS antenna', credit: 'Karlbrix · CC BY-SA 4.0' },
      { src: 'media/stock/g-interests-2.webp', mid: 'media/stock/g-interests-2-m.webp', thumb: 'media/stock/g-interests-2-s.webp', alt: 'The Raisting satellite earth station', credit: 'Richard Bartz, Munich aka Makro Freak · CC BY-SA 2.5' },
      { src: 'media/stock/g-interests-3.webp', mid: 'media/stock/g-interests-3-m.webp', thumb: 'media/stock/g-interests-3-s.webp', alt: 'A 7-metre satellite dish', credit: 'Vsatinet · CC BY-SA 4.0' },
      { src: 'media/stock/g-interests-4.webp', mid: 'media/stock/g-interests-4-m.webp', thumb: 'media/stock/g-interests-4-s.webp', alt: 'A radio receiver circuit board', credit: 'Raimond Spekking · CC BY-SA 4.0' },
    ],
    // 08 The Duke: your KTM 250 Duke Gen 3
    duke: [
      { src: 'media/stock/g-duke-1.webp', mid: 'media/stock/g-duke-1-m.webp', thumb: 'media/stock/g-duke-1-s.webp', alt: 'KTM 390 Duke (2024), the Gen 3 Duke design', credit: 'Retired electrician · CC0' },
      { src: 'media/stock/g-duke-2.webp', mid: 'media/stock/g-duke-2-m.webp', thumb: 'media/stock/g-duke-2-s.webp', alt: 'KTM 390 Duke (2024), side view', credit: 'Retired electrician · CC0' },
    ],
    // Longboarding (stand-ins)
    longboard: [
      {src: 'media/stock/g-longboard-1.webp', mid: 'media/stock/g-longboard-1-m.webp', thumb: 'media/stock/g-longboard-1-s.webp', alt: 'Longboarding on a coastal road in Spain', credit: 'Downhill skater · CC BY-SA 4.0'},
      {src: 'media/stock/g-longboard-2.webp', mid: 'media/stock/g-longboard-2-m.webp', thumb: 'media/stock/g-longboard-2-s.webp', alt: 'A longboarder carving on a downhill road', credit: 'Corster686 · CC BY-SA 3.0'},
      {src: 'media/stock/g-longboard-3.webp', mid: 'media/stock/g-longboard-3-m.webp', thumb: 'media/stock/g-longboard-3-s.webp', alt: 'Longboarders on a road through the trees, Cerro de la Estrella', credit: 'Thayne Tuason · CC BY 4.0'},
      {src: 'media/stock/g-longboard-4.webp', mid: 'media/stock/g-longboard-4-m.webp', thumb: 'media/stock/g-longboard-4-s.webp', alt: 'Riders through the corners at Maryhill, Washington', credit: 'Thayne Tuason · CC BY-SA 4.0'},
      {src: 'media/stock/g-longboard-5.webp', mid: 'media/stock/g-longboard-5-m.webp', thumb: 'media/stock/g-longboard-5-s.webp', alt: 'A rider tucked low at the Taberg Downhill Challenge', credit: 'TheSwordfish · CC0'},
    ],
    // 09 Aquarium: your betta and tank
    aquarium: [
      { src: 'media/stock/g-aquarium-1.webp', mid: 'media/stock/g-aquarium-1-m.webp', thumb: 'media/stock/g-aquarium-1-s.webp', alt: 'A male betta', credit: 'ivabalk (Pixabay) · CC0' },
      { src: 'media/stock/g-aquarium-2.webp', mid: 'media/stock/g-aquarium-2-m.webp', thumb: 'media/stock/g-aquarium-2-s.webp', alt: 'A male betta beside its bubble nest', credit: 'ErgoSum88 · Public domain' },
      { src: 'media/stock/g-aquarium-3.webp', mid: 'media/stock/g-aquarium-3-m.webp', thumb: 'media/stock/g-aquarium-3-s.webp', alt: 'A betta with flowing fins', credit: 'Denise Chan · CC BY-SA 2.0' },
      { src: 'media/stock/g-aquarium-4.webp', mid: 'media/stock/g-aquarium-4-m.webp', thumb: 'media/stock/g-aquarium-4-s.webp', alt: 'A small planted aquascape', credit: 'Trstcantik · CC0' },
      { src: 'media/stock/g-aquarium-5.webp', mid: 'media/stock/g-aquarium-5-m.webp', thumb: 'media/stock/g-aquarium-5-s.webp', alt: 'A planted aquarium with shrimp', credit: 'Snehayan · CC BY 4.0' },
      { src: 'media/stock/g-aquarium-6.webp', mid: 'media/stock/g-aquarium-6-m.webp', thumb: 'media/stock/g-aquarium-6-s.webp', alt: 'A long planted aquascape', credit: 'Cho jaesun · CC BY-SA 3.0' },
    ],
    // 10 Drawing: your portrait sketches
    drawings: [
      { src: 'media/stock/g-drawings-1.webp', mid: 'media/stock/g-drawings-1-m.webp', thumb: 'media/stock/g-drawings-1-s.webp', alt: 'A pencil portrait of an old woman', credit: 'Maurice Flesier · CC0' },
      { src: 'media/stock/g-drawings-2.webp', mid: 'media/stock/g-drawings-2-m.webp', thumb: 'media/stock/g-drawings-2-s.webp', alt: 'A pencil portrait', credit: 'Martin xcorel0071 · CC BY-SA 4.0' },
      { src: 'media/stock/g-drawings-3.webp', mid: 'media/stock/g-drawings-3-m.webp', thumb: 'media/stock/g-drawings-3-s.webp', alt: 'A pencil portrait of a man with glasses', credit: 'W.carter · CC BY-SA 4.0' },
      { src: 'media/stock/g-drawings-4.webp', mid: 'media/stock/g-drawings-4-m.webp', thumb: 'media/stock/g-drawings-4-s.webp', alt: 'A pencil portrait of an elderly lady', credit: 'Gyebnr123 · CC BY-SA 4.0' },
      { src: 'media/stock/g-drawings-5.webp', mid: 'media/stock/g-drawings-5-m.webp', thumb: 'media/stock/g-drawings-5-s.webp', alt: 'A pencil portrait by Ingres, 1816', credit: 'Didier Descouens · Public domain' },
    ],
    // 11 Card magic: your tricks (videos work: .mp4)
    magic: [
      { src: 'media/stock/g-magic-1.webp', mid: 'media/stock/g-magic-1-m.webp', thumb: 'media/stock/g-magic-1-s.webp', alt: 'A fanned deck of playing cards', credit: 'Christian Gidlöf · Public domain' },
      { src: 'media/stock/g-magic-2.webp', mid: 'media/stock/g-magic-2-m.webp', thumb: 'media/stock/g-magic-2-s.webp', alt: 'Four aces held in one hand', credit: 'Enoch Lau · CC BY-SA 3.0' },
      { src: 'media/stock/g-magic-3.webp', mid: 'media/stock/g-magic-3-m.webp', thumb: 'media/stock/g-magic-3-s.webp', alt: 'An ace of spades, late 19th century', credit: 'B.P. Grimaud · Public domain' },
      { src: 'media/stock/g-magic-4.webp', mid: 'media/stock/g-magic-4-m.webp', thumb: 'media/stock/g-magic-4-s.webp', alt: 'Playing cards spread on a table', credit: 'Rameshng · CC BY-SA 3.0' },
      { src: 'media/stock/g-magic-5.webp', mid: 'media/stock/g-magic-5-m.webp', thumb: 'media/stock/g-magic-5-s.webp', alt: 'A page from Howard Thurston’s Card Tricks', credit: 'Unknown · Public domain' },
    ],
    // 12 Creative: your photos and edits
    creative: [
      { src: 'media/stock/g-creative-1.webp', mid: 'media/stock/g-creative-1-m.webp', thumb: 'media/stock/g-creative-1-s.webp', alt: 'DJI Osmo Action 5 Pro', credit: 'Gannu03 · CC BY-SA 4.0' },
      { src: 'media/stock/g-creative-2.webp', mid: 'media/stock/g-creative-2-m.webp', thumb: 'media/stock/g-creative-2-s.webp', alt: 'DJI Osmo Action 5 Pro, front', credit: 'Gannu03 · CC BY-SA 4.0' },
      { src: 'media/stock/g-creative-3.webp', mid: 'media/stock/g-creative-3-m.webp', thumb: 'media/stock/g-creative-3-s.webp', alt: 'DJI Osmo Action 5 Pro, top view', credit: 'Gannu03 · CC BY-SA 4.0' },
      { src: 'media/stock/g-creative-4.webp', mid: 'media/stock/g-creative-4-m.webp', thumb: 'media/stock/g-creative-4-s.webp', alt: 'Tea hills of Munnar', credit: 'Gannu03 · CC BY-SA 4.0' },
    ],
    // 13 Photography: your own photographs
    photography: [
      { src: 'media/stock/g-photography-1.webp', mid: 'media/stock/g-photography-1-m.webp', thumb: 'media/stock/g-photography-1-s.webp', alt: 'Fishing boats at dawn, Marina Beach, Chennai', credit: 'D. Vasanth Kumar · CC BY-SA 4.0' },
      { src: 'media/stock/g-photography-2.webp', mid: 'media/stock/g-photography-2-m.webp', thumb: 'media/stock/g-photography-2-s.webp', alt: 'Sunlight glittering on the sea, Marina Beach', credit: 'D. Vasanth Kumar · CC BY-SA 4.0' },
      { src: 'media/stock/g-photography-3.webp', mid: 'media/stock/g-photography-3-m.webp', thumb: 'media/stock/g-photography-3-s.webp', alt: 'Houseboats on the Kerala backwaters', credit: 'Vyacheslav Argenberg · CC BY 4.0' },
      { src: 'media/stock/g-photography-4.webp', mid: 'media/stock/g-photography-4-m.webp', thumb: 'media/stock/g-photography-4-s.webp', alt: 'Evening on Vembanad Lake, Kerala', credit: 'Vyacheslav Argenberg · CC BY 4.0' },
      { src: 'media/stock/g-photography-5.webp', mid: 'media/stock/g-photography-5-m.webp', thumb: 'media/stock/g-photography-5-s.webp', alt: 'Hills and tea gardens in the Nilgiris', credit: 'Timothy A. Gonsalves · CC BY-SA 4.0' },
    ],
  },

  /* chapter 08's tank video. To use your own: name it video.mp4 (portrait works best),
     put it in photos/08-aquarium-fish/ and run update-photos.bat. Now: a free stand-in clip from Wikimedia Commons. */
  aquariumVideo: 'media/stock/betta-tank.mp4',
  aquariumVideoSmall: 'media/stock/betta-tank-m.mp4',   // phones: 640 px, a fifth of the size
  aquariumPoster: 'media/stock/betta-tank.jpg',
  aquariumCredit: 'Stand-in footage: FalkinsOG · CC BY-SA 4.0',

  /* chapter 07's longboard video. To use your own: name it video.mp4 (landscape works best),
     put it in photos/07-skateboarding/ and run update-photos.bat.
     Now: a free stand-in clip from Wikimedia Commons (Leitz Cine Wetzlar, trimmed, sound removed). */
  // a YouTube video for this chapter instead (the id from its link: youtube.com/shorts/<id>).
  // Used unless photos/07-skateboarding/ has your own video.mp4. Leave '' to use the clip below.
  longboardYouTube: 'm_x_viwBBLs',
  longboardYouTubeCredit: 'Video: Ambroise Trt · YouTube',
  longboardYouTubeTag: 'Downhill cam',
  longboardVideo: 'media/stock/longboard-ride.mp4',
  longboardVideoSmall: 'media/stock/longboard-ride-m.mp4',
  longboardPoster: 'media/stock/longboard-ride.jpg',
  longboardCredit: 'Stand-in footage: Leitz Cine Wetzlar · CC BY 3.0',

  /* projects: rows in the Projects panel. media opens a gallery.
     media items: { src, alt, credit } for an image, or { diagram: 'constellation' | 'itu' | 'ground' } */
  projects: [
    { title: 'LEO-PNT satellite constellation research', note: 'Low-Earth-orbit constellations for positioning, navigation and timing', tag: 'Research',
      media: [{ diagram: 'constellation' }, { src: 'media/stock/f72682414.webp', alt: 'Earth seen from the International Space Station', credit: 'NASA/Goddard · CC BY 2.0' }] },
    { title: 'ITU satellite network filing workflow', note: 'The steps to file a satellite network with the ITU', tag: 'Regulatory',
      media: [{ diagram: 'itu' }] },
    { title: 'Satellite vendor research and database', note: 'Vendors researched and kept in one database', tag: 'Procurement',
      media: [{ src: 'media/stock/f110369016.webp', alt: 'A spacecraft in a clean room during integration', credit: 'NASA · Public domain' }] },
    { title: 'Ground-segment network architecture', note: 'How the ground segment’s network is laid out', tag: 'Networking',
      media: [{ diagram: 'ground' }, { src: 'media/stock/f134309329.webp', alt: 'Antennas at Awarua Satellite Ground Station', credit: 'Satopsnz · CC BY-SA 4.0' }, { src: 'media/stock/f18557613.webp', alt: 'Satellite ground station GARS O’Higgins', credit: 'DLR · CC BY 3.0 DE' }] },
    { title: 'Aerospace facility development', note: 'Developing and equipping an aerospace facility', tag: 'Infrastructure',
      media: [{ src: 'media/stock/f110369016.webp', alt: 'Spacecraft integration in a clean room', credit: 'NASA · Public domain' }] },
    { title: 'Mission Control Centre and AIT', note: 'A career study of mission control and assembly, integration and testing', tag: 'Career',
      media: [{ src: 'media/stock/f78959000.webp', alt: 'Mission Operations Control Room during Apollo 9', credit: 'NASA · Public domain' }, { src: 'media/stock/f15942935.webp', alt: 'The International Space Station', credit: 'NASA · Public domain' }] },
    { title: 'Drone show operations', note: '5+ large-scale light shows at AeroDome with zero safety incidents', tag: 'Field operations',
      media: [{ src: 'media/stock/f69306462.webp', alt: 'A quadcopter drone in flight', credit: 'Josh Sorenson · CC0' }] },
    { title: 'Bespoke 6-inch UAV arm', note: 'A custom arm that made drone assembly and deployment faster', tag: 'Design', media: [] },
    { title: 'Drone packaging and SOPs', note: 'Custom packaging for 50+ drones, and the SOPs the crew worked from', tag: 'Operations', media: [] },
    { title: 'Media storage and organisation', note: 'Experiments in storing and sorting a growing media library', tag: 'Personal', media: [] },
    { title: 'Personal website and workspace', note: 'This site and the digital workspace around it', tag: 'Personal', media: [] },
  ],

  /* Notes archive: searchable + filterable.
     type: learning | research | case-study | idea | reading | tool | observation */
  notes: [
    { title: 'LEO-PNT satellite constellations', type: 'research', status: 'Ongoing', tags: ['LEO-PNT', 'Satellites'] },
    { title: 'ITU satellite network filing workflow', type: 'research', status: 'Ongoing', tags: ['ITU', 'Regulatory'] },
    { title: 'Ground-segment network architecture', type: 'research', status: 'Ongoing', tags: ['Ground segment', 'Networking'] },
    { title: 'RF and inter-satellite links', type: 'learning', status: 'Ongoing', tags: ['RF', 'ISL'] },
    { title: 'GNSS and navigation', type: 'learning', status: 'Ongoing', tags: ['GNSS', 'PNT'] },
    { title: 'Mission operations', type: 'learning', status: 'Ongoing', tags: ['Operations'] },
    { title: 'Media storage and organisation', type: 'idea', status: 'Ongoing', tags: ['Workflow'] },
  ],
};
