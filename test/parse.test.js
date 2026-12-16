import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseFeed, previousPrice, money, mergeDeals } from "../lib/parse.js";

const xml = readFileSync(new URL("./fixture.xml", import.meta.url), "utf8");

test("parses every item", () => {
  const d = parseFeed(xml);
  assert.equal(d.length, 4);
});

test("reads retailer, price, heat, category and clean link", () => {
  const [a] = parseFeed(xml);
  assert.equal(a.retailer, "Sainsbury's");
  assert.equal(a.price, 23.33);
  assert.equal(a.heat, 101);
  assert.equal(a.category, "Family & Kids");
  assert.equal(a.title, "LEGO Star Wars 75438 Yoda Bust (399 pieces)");
  assert.equal(a.url, "https://www.hotukdeals.com/deals/lego-yoda-5065985");
  assert.equal(a.id, "5065985");
});

test("works out the saving from 'down from'", () => {
  const [a] = parseFeed(xml);
  assert.equal(a.wasPrice, 35);
  assert.equal(a.discount, 33);
});

test("handles comma prices and missing price", () => {
  const d = parseFeed(xml);
  assert.equal(d[1].price, 1614.15);
  assert.equal(d[2].price, null);
  assert.equal(d[2].retailer, "White Stuff");
  assert.equal(d[2].discount, 50);
});

test("no invented discount when no previous price", () => {
  const d = parseFeed(xml);
  assert.equal(d[3].discount, null);
  assert.equal(d[3].wasPrice, null);
});

test("helpers", () => {
  assert.equal(money("£1,299.99"), 1299.99);
  assert.equal(previousPrice("Was £49.99 now £20"), 49.99);
  assert.equal(previousPrice("RRP £60"), 60);
  assert.equal(mergeDeals([parseFeed(xml), parseFeed(xml)]).length, 4);
});
