import assert from "node:assert/strict";
import { consult, summarize } from "../lib/ai/project-brief";

const projects = async () => [
  { name: "Hidden website", isPublished: false },
  { name: "Fast Chat", stack: "SignalR" },
  { name: "Corporate Website" },
];

async function run() {
  const ask = (q: string, b?: unknown) => consult(q, b, projects);
  const interest = await ask("iş yapmak istiyorum aliyle ben");
  assert.match(interest!.answer, /pozisyon.*proje/);
  const offer = await ask("iş teklifi  vermek istiyorum", interest?.brief);
  assert.match(offer!.answer, /pozisyon/);
  const position = await ask("Junior .NET Backend", offer?.brief);
  assert.match(position!.answer, /hibrit/);
  const ready = await ask("Uzaktan", position?.brief);
  assert.ok(ready?.brief?.done);
  assert.match(ready.answer, /Junior .NET Backend.*\n.*Uzaktan/);
  assert.doesNotMatch(ready.answer, /bütçe|teslim/i);
  for (const q of [
    "Ali’yle iş yapmak istiyorum",
    "aliyle calismak istiyorum",
    "birlikte iş yapalım",
    "is yapmak istiyom",
  ]) {
    assert.equal((await ask(q))?.brief?.kind, "interest", q);
  }
  for (const q of [
    "İş teklifi vermek istiyorum",
    "İşe almak istiyoruz",
    "Ekibimize katılmasını istiyorum",
    "We have a job offer for Ali",
  ]) {
    assert.equal((await ask(q))?.brief?.kind, "job", q);
  }
  assert.match((await ask("Proje", interest?.brief))!.answer, /sektör/);
  assert.equal(await ask("Ali ne iş yapar?"), undefined);
  assert.equal(await ask("Aliyle çalışmak istemiyorum"), undefined);
  const dev = await ask("Yazılım geliştirici", offer?.brief);
  assert.match(dev!.answer, /hibrit/);
  const start = await ask("İşletmem için web sitesi yaptırmak istiyorum");
  assert.match(start!.answer, /sektör/);
  const cafe = await ask("Kafe işletiyorum", start!.brief);
  assert.match(cafe!.answer, /Corporate Website/);
  assert.doesNotMatch(cafe!.answer, /Hidden/);
  const budget = await ask("30.000 TL", cafe!.brief);
  assert.equal(budget!.brief?.budget, "30.000 TL");
  const final = await ask("1 Mart 2027", budget!.brief);
  assert.ok(final?.brief?.done);
  assert.match(summarize(final.brief), /Hedef tarih: 1 Mart 2027/);
  assert.equal((await ask("iptal", final.brief))?.brief, null);
  const hire = await ask("I want to hire Ali");
  const sector = await ask("Education", hire?.brief);
  const need = await ask("We need a chat app", sector?.brief);
  assert.match(need!.answer, /Fast Chat/);
  const skip = await ask("Skip", need?.brief);
  assert.ok(skip?.brief?.done);
  assert.doesNotMatch(skip.answer, /Budget:|Target date:/);
  assert.equal(await ask("Ali kimdir?"), undefined);
  assert.equal(await ask("skip", { language: "en", sector: "test@example.org" }), undefined);
  assert.equal((await ask("Ne kadar tutar?", cafe?.brief))?.brief?.budget, undefined);
  assert.equal((await ask("Özel: gizli", cafe?.brief))?.brief?.budget, undefined);
  console.log("Project brief checks passed");
}
void run();
