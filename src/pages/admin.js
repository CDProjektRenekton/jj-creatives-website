// The admin page (/admin/): a plain shell that public/assets/js/admin/app.js fills in. It holds no data of its own;
// everything comes from /api/admin after sign-in. Not linked from the site, not in the sitemap, not indexed.
import { monogram } from '../monogram.js';

export function adminPage() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Admin — JJ Creatives</title>
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="same-origin">
<meta name="theme-color" content="#0b0a08">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,300..800&family=Bebas+Neue&display=swap">
<link rel="stylesheet" href="/assets/css/admin.css">
</head>
<body>
<template id="mark">${monogram({ id: 'admg' })}</template>
<div id="app" class="adm-app"><p class="adm-boot">Opening the admin…</p></div>
<noscript><p class="adm-boot">The admin needs JavaScript.</p></noscript>
<script type="module" src="/assets/js/admin/app.js"></script>
</body>
</html>
`;
}
