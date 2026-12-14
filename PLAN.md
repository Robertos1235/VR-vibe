# Plán implementace: Kawaii těžba v kaňonu

## 1. Cíl
Hráč se ocitne v pastelovém kaňonu při západu slunce, kde rukou zvedne krumpáč a těží zářivé nerosty ze skály před sebou. Vytěžené zlaté nuggety následně sbírá, dokud nenasbírá 25 kusů a nedosáhne cíle.

## 2. Scéna
- **Nebe a slunce:** pastelově lososové nebe (`#ffb7a5`), velké kawaii slunce (`#ffe082`) a obláčky z koulí (`#fff0f5`) ve vzdálenosti 4–5 m.
- **Kaňon a zem:** teplá písková podlaha (`#f4b183`) a okolní terakotové stěny kaňonu z kvádrů (`#e08e79`, `#d4746a`) ve vzdálenosti 2,5–4 m.
- **Pracovní skalka před hráčem:** plochý balvan (`0 0.45 -0.5`) nesoucí krumpáč vlevo (`-0.25 0.85 -0.45`) a nerostnou žílu uprostřed (`0 0.9 -0.5`).
- **Nerost, nuggety a text:** růžovo-zlaté krystaly z jehlanů (`#ff85a2`, `#ffd54f`), vyskakující zlaté nuggety (`0.22 0.85 -0.45`, průměr 0,07 m) a nápis `a-text` (`0 1.8 -2.2`, šířka 3).

## 3. Interakce
- **Zvednutí krumpáče:** hráč rukou chytí krumpáč (`grabbable`, událost `uchopeno`), čímž ho aktivuje pro těžbu.
- **Těžba nerostu:** přiblížením drženého krumpáče k nerostu (nebo dotykem `dotyk` / štípnutím paprskem `click`) se nerost zatřese a uvolní zlatý nugget.
- **Sběr nuggetů:** hráč vytěžený nugget chytí rukou (`grabbable`), dotkne se ho prstem (`dotyk`) nebo na něj štípne paprskem (`click`), čímž nugget zmizí a přičte se do skóre `0 / 25`.

## 4. Komponenty (`js/main.js`)
- `krumpac-tezba`: sleduje uchopení krumpáče a při jeho přiblížení k nerostu vyvolá událost těžby.
- `nerost-zdroj`: reaguje na těžbu (i `click` a `dotyk`), animuje krátký otřes krystalu a vytvoří nový nugget na dosah ruky.
- `nugget-sber`: po uchopení, dotyku či kliknutí odstraní nugget a odešle událost o sebrání.
- `pocitadlo-nugget`: aktualizuje textový ukazatel `Nuggety: X / 25` a při 25 kusech zobrazí gratulaci k výhře.

## 5. Kroky implementace
1. Vyčistit ukázkovou scénu v `index.html` a doplnit nebe, slunce, mraky, podlahu a stěny kaňonu.
2. Přidat do `index.html` pracovní skalku, krumpáč (`grabbable`), nerost (`class="clickable"`, `dotyk`) a `a-text` pro skóre.
3. Implementovat v `js/main.js` komponenty `krumpac-tezba` a `nerost-zdroj` pro tvorbu nuggetů.
4. Implementovat komponenty `nugget-sber` a `pocitadlo-nugget` pro sběr a dosažení cíle 25 nugget.
5. Otestovat na PC (klikání myší) i v Meta Quest 3 (uchopení krumpáče, těžba a sběr rukou).

## 6. Předpoklady
- Všechny objekty tvoří jen základní A-Frame primitiva bez externích 3D modelů a textur.
- Na PC bez brýlí není možné krumpáč uchopit, proto těžba i sběr fungují také přes `click` a `dotyk`.
- Těžba má pevnou odmlku 0,6 s mezi údery a na skalce mohou ležet nejvýše 3 nevyzvednuté nuggety najednou.
- Hra končí zobrazením gratulačního textu v `a-text` bez automatického restartu.

## 7. Mimo rozsah
- Zvukové efekty, částicové efekty a pokročilá fyzika odletujících kamenů.
- Více typů nerostů, vylepšování krumpáče, obchod nebo časomíra.
- Reset tlačítko a ukládání nejvyššího skóre.
