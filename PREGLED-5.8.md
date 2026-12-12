# ZZZS PRO 5.8.0-rc.1, pregledna različica

Ta različica je pripravljena v ločeni veji, brez združitve ali objave na GitHub Pages. Izhodišče je 5.7.6. Odprite `index.html` lokalno za ogled pred objavo.

## Vključeno iz predložene različice 5.8

- Štirje koraki: Status, Načrt, Pogoji in cena, Rezultat. Izpis pravic po čeljustih je na vrhu Rezultata in se vključi v kopirano analizo.
- Mobilni odontogram, ločeno urejanje načrtov, klinična presoja po vrzelih in razložen razlog, zakaj prenosa cenovne primerjave še ni mogoče uporabiti.
- Sprememba zobnega statusa ne izbriše načrta druge čeljusti. Če se spremeni klinični status zoba, ne pa nabor odsotnih zob, načrt ostane, potrditve zadevne čeljusti pa se razveljavijo. Razveljavitev ne obudi predhodno potrjene cene.
- Ločeni oznaki za samoplačniški vsadek in vsadek po 30. členu. Rezultat pri vsadkih zahteva ročno presojo; ne potrjuje nove pravice samodejno.

## Zadržki pred objavo

- Razlaga »vsaj pet« pri skupini vrzeli (29/1/2) in izločanje osmic pri 3 + 2 (29/1/3) nista vgrajena kot dokončna nova pogoja. Kjer bi razlagi spremenili izid osnovnega štetja iz 5.7.6, program prikaže ročno presojo. Besedilo za preverjanje: [29. člen Pravil OZZ](https://pisrs.si/pregledPredpisa?id=PRAV3562).
- Samodejno shranjevanje in ponudba za obnovitev statusov v brskalniku sta odstranjena. Brisanje ni potrebno: različica ne bere ali zapisuje predhodno shranjenih statusov. Za testiranje uporabljajte izmišljene podatke.
- Tarifnih točk ter klinične ali pravne pravilnosti nismo neodvisno potrdili. Pred produkcijsko objavo preverite tarife in razlagi, ki zahtevata presojo.

## Izvedeni preizkusi

- `node test-engine.mjs`: 20 ciljanih testov pravil in opozoril.
- 100 sintetičnih zobnih statusov (200 čeljusti), po štirje cenovni scenariji: začetni kriteriji se ujemajo z 5.7.6; 17 čeljusti z odvisnostjo od razlage je preusmerjenih v ročno presojo. To je regresijski, ne neodvisni pravni preizkus.
- Chromium, namizni in mobilni prikaz: štirje koraki, shematske oznake in ločena načrta, enaka cena v primeru 11, 14–16 in 24–25, ujemanje izpisa z odložiščem, razveljavitev klinične potrditve po spremembi prognoze ter brez shranjevanja statusa po ponovnem odprtju.
