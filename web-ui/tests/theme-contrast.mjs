import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
const tokens = (selector) => Object.fromEntries(
  [...css.matchAll(new RegExp(`(?:^|\\n)${selector}\\s*\\{([^}]*)\\}`, 'g'))]
    .flatMap((match) => [...match[1].matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)])
    .map(([, key, val]) => [key, val])
);
const luminance = (hex) => {
  const rgb = hex.slice(1).match(/../g).map((c) => parseInt(c, 16) / 255)
    .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
};
const ratio = (a, b) => { const l = [luminance(a), luminance(b)].sort((x,y)=>y-x); return (l[0]+0.05)/(l[1]+0.05); };
const light = tokens(':root');
const dark = { ...light, ...tokens('\\.dark') };
let checked = 0;
for (const [theme, palette] of Object.entries({ light, dark })) {
  const pairs = [
    ['foreground','background'], ['card-foreground','card'],
    ['chat-user-foreground','chat-user'], ['chat-code-foreground','chat-code'],
    ['sidebar-foreground','sidebar'], ['primary-foreground','primary'],
    ['popover-foreground','popover'], ['chat-link','secondary'],
    ['chat-link','card'], ['chat-link','background'], ['chat-link','chat-user'],
    ...['background','card','sidebar','muted','secondary','popover'].map(bg=>['muted-foreground',bg]),
    ...['chat-info','chat-danger','chat-success','chat-warning'].flatMap(fg=>['card','secondary','background'].map(bg=>[fg,bg])),
    ['primary','sidebar'], ['chat-info','secondary'],
  ];
  for(const [fg,bg] of pairs) {
    const actual = ratio(palette[fg],palette[bg]);
    assert.ok(actual >= 4.5, `${theme}: ${fg}/${bg}: ${actual.toFixed(2)} < 4.5`);
    checked++;
  }
  for(const bg of ['card','background','sidebar','secondary']) {
    assert.ok(ratio(palette['chat-focus'],palette[bg]) >= 3, `${theme}: weak focus outline against ${bg}`);
    checked++;
  }
}
assert.ok(!readFileSync(new URL('../src/components/ChatArea.tsx', import.meta.url),'utf8').includes('prose-invert'), 'no unconditional inverted prose');
console.log(`${checked} light/dark contrast pairs pass (4.5:1 normal text, 3:1 focus indicators)`);
