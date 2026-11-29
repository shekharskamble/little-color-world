// Generates the Birds pages from the owner's "kawaii-birds" bundle (art/svg/birds/pack/<NN>.svg, from
// ~/Desktop/Little Color World/Birds/kawaii-birds_Bundle_Part1of2/SVG/Bundle_<N>.svg, 1–93; added 2026-11-27, owner:
// "do not redraw do not modify eyes").
//   npx tsx tools/birds/generate.ts              writes art/svg/birds/bird-<id>.svg
// Unlike Space and Flowers there is no line-trimming step (only tools/birds/fix.sh closes a few open outlines): this pack's lines are already 8–9 page units wide, under the
// other packs' 10.5, so every line, eye and shine is used exactly as drawn. The white areas become colourable
// (tools/art/clipart.ts addClipart with smallParts; eye shines stay white). No background; big and centred.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { addClipart, Art, loadClipart, type Merge } from '../art/clipart';
import { ROOT, writePages, type GeneratedPage } from '../art/layered';

/** Big and centred: a little margin inside the 1024×768 page. */
const FIT = { footY: 0, centerY: 384, height: 690, maxWidth: 930 };

/** `src` is the source file number; the page id is `bird-<id>`. */
type Pic = { id: string; src: string; title: string; subtitle: string; merge?: Merge[] };

/**
 * Feeding Time's nest is woven from little straws (81 regions, over the 80 allowed for age 4-5). The bottom rows are
 * coloured as one region instead; their lines are still drawn.
 */
const FEEDING_NEST: Merge[] = [{ name: 'nest-bottom', within: [[[230, 640], [720, 640], [720, 740], [230, 740]]] }];

const PICS: Pic[] = [
  { id: 'flower-birdie', src: '01', title: 'Flower Birdie', subtitle: 'A birdie with a flower!' },
  { id: 'mother-hen', src: '02', title: 'Mother Hen', subtitle: 'A hen hugs her three chicks!' },
  { id: 'hen-and-chicks', src: '03', title: 'Hen and Chicks', subtitle: 'Two chicks snuggle with mum!' },
  { id: 'rainy-duckling', src: '04', title: 'Rainy Day Duckling', subtitle: 'Boots and a raincoat!' },
  { id: 'lovebirds', src: '05', title: 'Lovebirds', subtitle: 'Two birds and a big heart!' },
  { id: 'witch-owl', src: '06', title: 'Witch Owl', subtitle: 'An owl in a pointy hat!' },
  { id: 'budgie-friends', src: '07', title: 'Budgie Friends', subtitle: 'Two little budgies!' },
  { id: 'nest-mama', src: '08', title: 'Nest Mama', subtitle: 'Mama keeps her babies warm!' },
  { id: 'bonnet-bird', src: '09', title: 'Bonnet Bird', subtitle: 'A sleepy bird in a bonnet!' },
  { id: 'ballerina-swan', src: '10', title: 'Ballerina Swan', subtitle: 'A swan in a tutu!' },
  { id: 'angel-bird', src: '11', title: 'Angel Bird', subtitle: 'A little bird with a halo!' },
  { id: 'apron-goose', src: '12', title: 'Apron Goose', subtitle: 'A goose in a pretty apron!' },
  { id: 'mushroom-quail', src: '13', title: 'Mushroom Quail', subtitle: 'A quail finds a mushroom!' },
  { id: 'parrot-pals', src: '14', title: 'Parrot Pals', subtitle: 'Two parrots side by side!' },
  { id: 'mama-duck', src: '15', title: 'Mama Duck', subtitle: 'A duck and her ducklings!' },
  { id: 'witch-owlet', src: '16', title: 'Witch Owlet', subtitle: 'A happy owl in a cape!' },
  { id: 'angel-chick', src: '17', title: 'Angel Chick', subtitle: 'A chick flaps its wings!' },
  { id: 'basket-quail', src: '18', title: 'Basket Quail', subtitle: 'A basket full of mushrooms!' },
  { id: 'cozy-doves', src: '19', title: 'Cozy Doves', subtitle: 'Two doves take a nap!' },
  { id: 'dancing-goose', src: '20', title: 'Dancing Goose', subtitle: 'A goose kicks up its foot!' },
  { id: 'budgie-buddies', src: '21', title: 'Budgie Buddies', subtitle: 'Best friends forever!' },
  { id: 'robin-nest', src: '22', title: 'Robin Nest', subtitle: 'A robin and her babies!' },
  { id: 'sleepy-lovebirds', src: '23', title: 'Sleepy Lovebirds', subtitle: 'Yawn! Time for bed!' },
  { id: 'flamingo-love', src: '24', title: 'Flamingo Love', subtitle: 'Two flamingos make a heart!' },
  { id: 'duck-apron', src: '25', title: 'Little Duck', subtitle: 'A duck with a bow!' },
  { id: 'mushroom-bird', src: '26', title: 'Mushroom Bird', subtitle: 'A round bird hugs a mushroom!' },
  { id: 'moon-owl', src: '27', title: 'Moon Owl', subtitle: 'An owl with a starry hat!' },
  { id: 'kissing-doves', src: '28', title: 'Kissing Doves', subtitle: 'Mwah! Two happy doves!' },
  { id: 'farm-goose', src: '29', title: 'Farm Goose', subtitle: 'A goose ready to help!' },
  { id: 'hen-walk', src: '30', title: 'Hen Walk', subtitle: 'Follow me, little chicks!' },
  // Sources 31–93 added 2026-11-27 (owner: "lets add rest from the folder"); several are close variants of 1–30.
  { id: 'puddle-duckling', src: '31', title: 'Puddle Duckling', subtitle: 'Splish splash in the rain!' },
  { id: 'polka-bonnet', src: '32', title: 'Polka Dot Bonnet', subtitle: 'A bird in a spotty bonnet!' },
  { id: 'robin-eggs', src: '33', title: 'Robin and Eggs', subtitle: 'Three eggs in a cosy nest!' },
  { id: 'hen-parade', src: '34', title: 'Hen Parade', subtitle: 'Mum leads the way!' },
  { id: 'blossom-bird', src: '35', title: 'Blossom Bird', subtitle: 'Flowers on her head!' },
  { id: 'nest-of-chicks', src: '36', title: 'Nest of Chicks', subtitle: 'Three chicks peek out!' },
  { id: 'cockatoo-pals', src: '37', title: 'Cockatoo Pals', subtitle: 'Two cockatoos say hello!' },
  { id: 'owl-wizard', src: '38', title: 'Owl Wizard', subtitle: 'An owl holds the moon!' },
  { id: 'perching-owl', src: '39', title: 'Perching Owl', subtitle: 'An owl on a branch!' },
  { id: 'sleepy-twins', src: '40', title: 'Sleepy Twins', subtitle: 'Two birds side by side!' },
  { id: 'snuggle-birds', src: '41', title: 'Snuggle Birds', subtitle: 'A big warm hug!' },
  { id: 'leaping-swan', src: '42', title: 'Leaping Swan', subtitle: 'A swan dances high!' },
  { id: 'cherry-blossom-bird', src: '43', title: 'Cherry Blossom Bird', subtitle: 'A round bird with petals!' },
  { id: 'parrot-hug', src: '44', title: 'Parrot Hug', subtitle: 'Two parrots hold wings!' },
  { id: 'happy-duckling', src: '45', title: 'Happy Duckling', subtitle: 'A duckling kicks its boot!' },
  { id: 'cuddle-doves', src: '46', title: 'Cuddle Doves', subtitle: 'Two doves cuddle up!' },
  { id: 'little-wizard-owl', src: '47', title: 'Little Wizard Owl', subtitle: 'A small owl with a big hat!' },
  { id: 'owl-friends', src: '48', title: 'Owl Friends', subtitle: 'Two owls hold hands!' },
  { id: 'moon-perch-owl', src: '49', title: 'Moon Perch Owl', subtitle: 'An owl with a moon charm!' },
  { id: 'waving-chick', src: '50', title: 'Waving Chick', subtitle: 'Hello, little chick!' },
  { id: 'parrot-buddies', src: '51', title: 'Parrot Buddies', subtitle: 'Best friends hold hands!' },
  { id: 'halo-chick', src: '52', title: 'Halo Chick', subtitle: 'A sweet chick with a halo!' },
  { id: 'budgie-cuddle', src: '53', title: 'Budgie Cuddle', subtitle: 'A little hug for a friend!' },
  { id: 'heart-nest', src: '54', title: 'Heart Nest', subtitle: 'Two birds and a heart in a nest!' },
  { id: 'flying-angel', src: '55', title: 'Flying Angel', subtitle: 'An angel chick flies by!' },
  { id: 'peace-doves', src: '56', title: 'Peace Doves', subtitle: 'Two doves and a heart!' },
  { id: 'raincoat-duck', src: '57', title: 'Raincoat Duck', subtitle: 'A duck in a hood and boots!' },
  { id: 'tutu-swan', src: '58', title: 'Tutu Swan', subtitle: 'A swan in a frilly tutu!' },
  { id: 'flower-friends', src: '59', title: 'Flower Friends', subtitle: 'Two birds and a flower!' },
  { id: 'mushroom-chick', src: '60', title: 'Mushroom Chick', subtitle: 'A chick by the mushrooms!' },
  { id: 'flying-owl', src: '61', title: 'Flying Owl', subtitle: 'An owl spreads its wings!' },
  { id: 'bonnet-nap', src: '62', title: 'Bonnet Nap', subtitle: 'A cosy nap in a bonnet!' },
  { id: 'bird-hug', src: '63', title: 'Bird Hug', subtitle: 'Two birds share a hug!' },
  { id: 'kissy-birds', src: '64', title: 'Kissy Birds', subtitle: 'A little kiss for you!' },
  { id: 'branch-pals', src: '65', title: 'Branch Pals', subtitle: 'Two birds on a branch!' },
  { id: 'duck-family', src: '66', title: 'Duck Family', subtitle: 'Mama duck and three ducklings!' },
  { id: 'feeding-time', src: '67', title: 'Feeding Time', subtitle: 'Babies are hungry!', merge: FEEDING_NEST },
  { id: 'scarf-goose', src: '68', title: 'Scarf Goose', subtitle: 'A goose in a headscarf!' },
  { id: 'egg-nest', src: '69', title: 'Egg Nest', subtitle: 'A bird keeps her eggs warm!' },
  { id: 'smiley-hug', src: '70', title: 'Smiley Hug', subtitle: 'Two happy birds hug!' },
  { id: 'sleepy-pals', src: '71', title: 'Sleepy Pals', subtitle: 'Shh, they are sleeping!' },
  { id: 'big-hug', src: '72', title: 'Big Hug', subtitle: 'The biggest bird hug!' },
  { id: 'sitting-duckling', src: '73', title: 'Sitting Duckling', subtitle: 'A duckling in a sun hat!' },
  { id: 'flamingo-heart', src: '74', title: 'Flamingo Heart', subtitle: 'Two flamingos make a heart!' },
  { id: 'dozing-doves', src: '75', title: 'Dozing Doves', subtitle: 'Two doves doze off!' },
  { id: 'bonnet-sleeper', src: '76', title: 'Bonnet Sleeper', subtitle: 'A sleepy bird in a bonnet!' },
  { id: 'kissing-birds', src: '77', title: 'Kissing Birds', subtitle: 'Two birds give a kiss!' },
  { id: 'hen-and-chicks-2', src: '78', title: 'Proud Hen', subtitle: 'A hen with her two chicks!' },
  { id: 'cosy-bonnet', src: '79', title: 'Cosy Bonnet', subtitle: 'Snug as a bug!' },
  { id: 'mushroom-hide', src: '80', title: 'Mushroom Hide and Seek', subtitle: 'Peekaboo behind the mushroom!' },
  { id: 'praying-angel', src: '81', title: 'Little Angel', subtitle: 'A little angel chick!' },
  { id: 'duck-walk', src: '82', title: 'Duck Walk', subtitle: 'Ducklings follow mum!' },
  { id: 'branch-bonnet', src: '83', title: 'Branch Bonnet Bird', subtitle: 'Resting on a branch!' },
  { id: 'swan-love', src: '84', title: 'Swan Love', subtitle: 'Two swans make a heart!' },
  { id: 'worm-snack', src: '85', title: 'Worm Snack', subtitle: 'Mum brings a worm!' },
  { id: 'duckling-crew', src: '86', title: 'Duckling Crew', subtitle: 'Mama and her ducklings!' },
  { id: 'nest-watch', src: '87', title: 'Nest Watch', subtitle: 'A bird looks after her eggs!' },
  { id: 'mushroom-buddy', src: '88', title: 'Mushroom Buddy', subtitle: 'A bird hugs a mushroom!' },
  { id: 'cozy-hen', src: '89', title: 'Cozy Hen', subtitle: 'Two chicks snuggle with mum!' },
  { id: 'flamingo-dance', src: '90', title: 'Flamingo Dance', subtitle: 'Two flamingos dance!' },
  { id: 'heart-apron-goose', src: '91', title: 'Heart Apron Goose', subtitle: 'A goose with a heart apron!' },
  { id: 'nest-cuddle', src: '92', title: 'Nest Cuddle', subtitle: 'A warm nest for the babies!' },
  { id: 'swan-ballet', src: '93', title: 'Swan Ballet', subtitle: 'On her tiptoes!' },
];

async function main() {
  const pages: GeneratedPage[] = [];
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1]!.split(',') : null;
  for (const p of PICS.filter((x) => !only || only.includes(`bird-${x.id}`))) {
    const a = new Art();
    // A few sources have an outline closed by tools/birds/fix.sh; the rest are used as drawn.
    const fixed = join(ROOT, `art/svg/birds/pack-fixed/${p.src}.svg`);
    const src = existsSync(fixed) ? fixed : join(ROOT, `art/svg/birds/pack/${p.src}.svg`);
    addClipart(a, loadClipart(src, FIT, { dedupe: true }), 1, { smallParts: true, merge: p.merge });
    pages.push({ id: `bird-${p.id}`, title: p.title, subtitle: p.subtitle, age: '4-5', regions: a.regions, details: a.details, lines: a.lines });
  }
  writePages(pages, join(ROOT, 'art/svg/birds'), 'birds', { theme: 'Birds', generator: 'tools/birds/generate.ts' });
}

if (require.main === module) void main();
