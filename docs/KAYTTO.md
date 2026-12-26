# KiertoIAM 1.7 • Käyttöönotto

## Oman historian siirtäminen

1. Säilytä vanha HTML. Avaa se alkuperäisessä selainprofiilissa ja tarkista Learning dashboardin luvut.
2. Vie V1.6.1:ssä **Backup & reset → Export JSON**. Säilytä kopio yksityisesti.
3. Avaa **KiertoIAM-1.7.html** yhdessä välilehdessä. Eri tiedostonimi voi tarkoittaa erillistä selaintallennusta. Jos vanhat tulokset ovat jo oikein, niitä ei tarvitse palauttaa uudelleen.
4. Jos tietoja puuttuu, avaa **Backup & reset → Restore backup**. Valitse kopio, tarkista esikatselu ja valitse **Review restore → Restore**. Palautus korvaa kohteen nykyisen harjoitteluhistorian. Vie kohteen tiedot ensin, jos haluat säilyttää ne.
5. Lataa sivu uudelleen. Vertaa suorituksia, opastuskertoja ja yrityksiä alkuperäiseen. Tarkista myös yksi vanha tulos ja mahdollinen keskeneräinen raportti.

V1.7 käyttää edelleen skeemaa 9. JSON-tiedoston app-arvo 1.6 on tarkoituksellinen yhteensopivuusmerkintä. Käytä saman harjoittelutilan muokkaamiseen yhtä välilehteä kerrallaan. Jos näkyviin tulee **Session only**, vie tarpeelliset tiedot ennen uudelleenlatausta. Varmista, kumman välilehden muutokset haluat säilyttää.

## Viiden minuutin käyttäjätesti

Tee kokeilut demossa, jolloin ne eivät vaikuta omaan historiaasi.

- **Raportti.** Aloita LAB + 03 ohjattuna. Avaa Configuration Report ja siirry SSPR-osiossa vuorotellen kolmeen kenttään. Vihjeen ja korostuksen tulee vaihtua kentän mukaan. Tarkista samalla, että portaalia voi käyttää raportin rinnalla.
- **Itsenäinen yritys.** Sulje raportti ja piilota opastus. Avaa raportti uudelleen. Vihjeiden tulee pysyä piilossa. Aiempi opastuksen käyttö jää yritystietoihin.
- **Erätuonti.** Avaa LAB 01 → Bulk create users. Kokeile kumpaakin harjoituserää. Vain virheetön erä saa edetä vahvistukseen.
- **Muisti.** Tarkista, että tulos näkyy Learning dashboardissa. Lataa demo uudelleen. Harjoitusten pitäisi olla jälleen aloittamatta.

## Keskeiset rajaukset

Käyttöliittymä jäljittelee valittuja hallintatehtäviä. Oikean palvelun roolit, lisenssit, näkyvyys, viiveet ja valikot voivat poiketa harjoituksesta. What If arvioi rajattua joukkoa ehtoja. Control check on KiertoIAMin lisätoiminto. Soveltuvan pakottavan käytännön puuttuminen ei osoita pääsyä palveluun. Legacy-näkymät ovat harjoittelua varten. Pisteet eivät vastaa virallista arviointia.
