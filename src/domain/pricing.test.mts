import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateAdminCakePrice,
  calculateCakePrice,
  getDecorationPrice,
  getFillingPricePerKg,
  normalizeOptionName,
} from "./pricing.ts";

test("normalizeOptionName приводить названия к одному виду", () => {
  assert.equal(normalizeOptionName('  «Красный   Бархат» '), "красный бархат");
  assert.equal(normalizeOptionName("МАНГО-МАРАКУЙЯ"), "манго-маракуйя");
});

test("расценки находится и по id, и по названию", () => {
  assert.equal(getFillingPricePerKg("velvet"), 5);
  assert.equal(getFillingPricePerKg("«Красный бархат»"), 5);
  assert.equal(getFillingPricePerKg("неизвестная"), 0);
  assert.equal(getDecorationPrice("berries"), 15);
  assert.equal(getDecorationPrice("Свежие ягоды"), 15);
  assert.equal(getDecorationPrice("неизвестный"), 0);
});

test("calculateCakePrice: база делится на минимальный вес", () => {
  // 120 BYN за 2 кг => 60 BYN/кг; начинка +8 BYN/кг; декор +15 BYN.
  const price = calculateCakePrice({
    productPrice: 120,
    minWeight: 2,
    weight: 3,
    filling: "манго",
    selectedDecorations: ["ягоды"],
  });

  assert.equal(price, 60 * 3 + 8 * 3 + 15);
});

test("calculateCakePrice: несколько видов декора складываются", () => {
  const price = calculateCakePrice({
    productPrice: 60,
    minWeight: 1,
    weight: 2,
    filling: "snickers",
    selectedDecorations: ["berries", "figures", "photo"],
  });

  assert.equal(price, 60 * 2 + 15 + 20 + 10);
});

test("calculateCakePrice: некорректные входные значения не дают NaN", () => {
  const price = calculateCakePrice({
    productPrice: Number.NaN,
    minWeight: 0,
    weight: 1,
    filling: "",
    selectedDecorations: [],
  });

  assert.equal(price, 60);
});

test("calculateAdminCakePrice сохраняет прежнюю формулу", () => {
  assert.equal(calculateAdminCakePrice(2, "velvet", ["berries"]), 60 * 2 + 5 * 2 + 15);
});
