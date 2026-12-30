"""DraBornCraft Pixel müzikleri. Ortak motif: üç boyutu anlatan, yükselen üç nota (D-A-D)."""
import sys
from concurrent.futures import ProcessPoolExecutor
from engine import I, Track, export, finale

A = 'D4:1 A4:1 D5:2 | F5:1.5 E5:.5 D5:1 C5:1 | C5:1.5 D5:.5 A4:2 | G4:1 A4:.5 C5:.5 G4:1 E4:1 | D4:1 A4:1 D5:2 | G5:1.5 F5:.5 D5:1 Bb4:1 | F5:1 E5:.5 D5:.5 C5:1 Bb4:1 | A4:3 C#5:1'
AC = 'Dm Bb F C Dm Gm Bb A'
B = 'F4:1 C5:1 F5:2 | E5:1.5 F5:.5 G5:1 C5:1 | D5:1 E5:.5 F5:.5 A5:2 | G5:1 F5:1 D5:2 | F4:1 C5:1 F5:2 | E5:1 G5:1 C6:2 | Bb5:1.5 A5:.5 G5:1 F5:1 | E5:2 C#5:2'
BC = 'F C Dm Bb F C Gm A'
i = I


def menu():
    T = Track('Prizma', 92)
    T.sec('Dm Dm Bb C').pad(i['slow'], 46, 45, 69, swell=14).ost(i['harp'], '0 1 2 3 4 3 2 1', .5, 58, 50, 'lead', pan=80).bass(i['contra'], '0:0:4', 58).mel(i['horn'], '-:4 D4:1 A4:1 D5:2 | -:4 G4:1 C5:1 E5:2', 66).wind(.7, 420)
    s = T.sec(AC).pad(i['strings'], 54, 48, 70, swell=12).ost(i['harp'], '0 2 3 4 5 4 3 2', .5, 56, 50, 'lead', pan=84).bass(i['contra'], '0:0:4', 66).mel(i['horn'], A, 80, harm=1).mel(i['cello'], A, 58, -12, 'orch')
    s.dr({'T': 'X.......o.......'}, .25, 62).roll(2, 20, 78, 'P').rise(4, .8)
    s = T.sec(BC).pad(i['strings'], 66, 50, 76, n=4).pad(i['choir'], 66, 55, 77, 'far').bass(i['contra'], '0:0:2 2:7:1 3:12:1', 78).bass(i['trombone'], '0:12:4', 56, bus='orch').mel(i['strings'], B, 90, bus='lead').mel(i['violin'], B, 70, 12, pan=48).ost(i['pizz'], '0 1 2 1', .5, 62, 50)
    s.dr({'T': 'X.....x.X...x.x.', 'P': 'X.......x.......', 'c': 'X' + '.' * 63, 's': 'x.o.x.o.x.o.x.o.'}, .25, 82).boom(0, 16).roll(1, 40, 96, 'P')
    s = T.sec('Gm Dm Bb F Gm Dm A A').pad(i['slow'], 48, 50, 72).ost(i['celesta'], '4 3 2 1 2 3', .5, 54, 60, 'lead', pan=86).bass(i['cello'], '0:12:4', 58).mel(i['flute'], 'D5:1.5 C5:.5 Bb4:2 | A4:3 F4:1 | F5:1.5 E5:.5 D5:2 | C5:4 | Bb4:1 C5:1 D5:1 G5:1 | F5:3 E5:1 | E5:2 C#5:2 | A4:1 C#5:1 E5:1 A5:1', 74).mel(i['clarinet'], '-:16 | G4:2 Bb4:2 | A4:4 | C#5:4 | C#5:4', 56)
    s.wind(.4, 700).roll(4, 14, 104, 'P').roll(4, 14, 92).rise(8, 1.2)
    s = T.sec(AC).pad(i['strings'], 74, 50, 78, n=4).pad(i['choir'], 80, 55, 79, 'far', n=4).ost(i['strings'], '0 0 1 0 2 0 1 0 0 0 1 0 2 1 3 2', .25, 66, 50, gate=.6).bass(i['contra'], '0:0:1 1:0:1 2:7:1 3:0:1', 86).bass(i['tuba'], '0:12:2 2:12:2', 72).mel(i['brass'], A, 92).mel(i['trumpet'], A, 86, pan=74).mel(i['strings'], A, 88, 12, pan=50).mel(i['horn'], A, 84, harm=1)
    s.dr({'T': 'X..x..x.X.x.x.xx', 'M': '..x...x...x...x.', 'P': 'X...x...X...x.x.', 'c': 'X' + '.' * 31, 'S': '....x.......x.oo', 's': 'xoxoxoxoxoxoxoxo'}, .25, 90).boom(0, 8, 16, 24).roll(1, 60, 110)
    T.sec('Bb C Dm Dm').pad(i['strings'], 74, 50, 77, n=4, swell=-22).pad(i['choir'], 76, 55, 77, 'far', swell=-22).bass(i['contra'], '0:0:4', 80).mel(i['brass'], 'F5:2 D5:2 | G5:2 E5:2 | D4:1 A4:1 D5:2 | A5:4', 88).ost(i['harp'], '0 1 2 3 4 5 6 5', .5, 54, 50, 'lead', pan=80).dr({'T': 'X.......x.......', 'c': 'X' + '.' * 31}, .25, 84).boom(0, 8)
    export(T, OUT + 'menu.mp3', {'far': .9})


def day():
    T = Track('Üç Ufuk', 88)
    G1 = 'G4:1 D5:1 G5:2 | F#5:1.5 E5:.5 D5:2 | E5:1 D5:.5 B4:.5 A4:1 G4:1 | A4:4 | G4:1 D5:1 G5:2 | B5:1.5 A5:.5 G5:1 E5:1 | D5:1 E5:.5 G5:.5 A5:1 F#5:1 | G5:4'
    H1 = 'G D Em D G C D G'
    T.sec('Gadd9 Cadd9 Gadd9 Dsus4'.replace('sus4', '')).pad(i['slow'], 44, 50, 74, swell=8).ost(i['harp'], '0 1 2 3 2 1', .5, 56, 55, 'lead', pan=84).wind(.5, 900).bass(i['cello'], '0:12:4', 50)
    T.sec(H1).pad(i['slow'], 48, 50, 72).ost(i['harp'], '0 2 3 2 4 3 2 1', .5, 54, 55, 'lead', pan=84).bass(i['contra'], '0:0:3 3:7:1', 58).mel(i['ocarina'], G1, 78).ost(i['pizz'], '0 . 1 . 2 . 1 .', .5, 52, 55)
    s = T.sec(H1).pad(i['strings'], 56, 50, 74).ost(i['nylon'], '0 1 2 3 1 2 3 4', .5, 58, 55, 'lead', pan=40).bass(i['contra'], '0:0:2 2:7:2', 66).mel(i['flute'], G1, 80, harm=1).mel(i['oboe'], '-:12 D5:1 C5:1 A4:2 | -:12 G4:4', 62)
    s.dr({'s': 'o.o.x.o.o.o.x.oo', 'T': 'x...........o...'}, .25, 60)
    T.sec('Em C G D Em C Am D').pad(i['strings'], 60, 50, 76, n=4).ost(i['harp'], '0 1 2 3 4 3 2 1', .5, 58, 52, 'lead', pan=84).bass(i['contra'], '0:0:4', 70).mel(i['horn'], 'E4:1 B4:1 E5:2 | G5:1.5 F#5:.5 E5:2 | D5:1.5 C5:.5 B4:2 | A4:4 | E4:1 B4:1 E5:2 | G5:1 A5:1 B5:2 | C6:1.5 B5:.5 A5:1 E5:1 | F#5:4', 76).mel(i['violin'], '-:4 | -:4 | B5:2 G5:2 | F#5:4 | G5:4 | E5:4 | E5:4 | D5:4', 58, pan=46).dr({'P': 'x.......o.......', 's': 'o.o.x.o.o.o.x.oo'}, .25, 62).rise(4, .5)
    s = T.sec(H1).pad(i['strings'], 68, 50, 78, n=4).pad(i['ooh'], 62, 55, 76, 'far').ost(i['nylon'], '0 1 2 3 1 2 3 4', .5, 60, 55, 'lead', pan=40).bass(i['contra'], '0:0:2 2:7:1 3:12:1', 76).mel(i['strings'], G1, 86).mel(i['flute'], G1, 74, 12, pan=80).mel(i['horn'], G1, 72, harm=1)
    s.dr({'T': 'X.....x.x...x...', 's': 'o.o.x.o.o.o.x.oo', 'P': 'X.......x.......', 'c': 'x' + '.' * 63, 'j': '....x.......x...'}, .25, 72)
    T.sec('Cadd9 G Cadd9 D').pad(i['slow'], 50, 50, 74, swell=-10).ost(i['harp'], '4 3 2 1 2 3', .5, 54, 55, 'lead', pan=84).bass(i['cello'], '0:12:4', 52).mel(i['ocarina'], 'E5:3 D5:1 | B4:4 | E5:2 G5:2 | A5:4', 68).wind(.5, 900)
    export(T, OUT + 'day.mp3', {'perc': .8}, loud=-16.5)


def night():
    T = Track('Yıldızların Altında', 68)
    M = 'A4:1 E5:1 A5:2 | G5:1.5 E5:.5 D5:2 | F5:1 E5:.5 D5:.5 C5:2 | B4:4 | A4:1 E5:1 A5:2 | C6:1.5 B5:.5 A5:2 | G5:1 F5:1 E5:1 D5:1 | E5:4'
    C = 'Am G F E Am F G Am'
    T.sec('Am Fmaj7 Am Em').pad(i['warm'], 46, 48, 70, 'far').ost(i['celesta'], '4 . 2 . 3 . 1 . 2 . . . . . . .', .25, 50, 69, 'lead', pan=86).bass(i['contra'], '0:0:4', 50).wind(.9, 380)
    T.sec(C).pad(i['slow'], 46, 48, 70).ost(i['harp'], '0 . 2 . 3 . 4 . 3 . 2 . 1 . 2 .', .25, 48, 57, 'lead', pan=80).bass(i['contra'], '0:0:4', 56).mel(i['clarinet'], M, 70, -12).wind(.6, 380)
    T.sec('Dm Am Dm Am F C E E').pad(i['choirpad'], 52, 50, 74, 'far').bass(i['cello'], '0:12:4', 52).ost(i['celesta'], '0 1 2 3 4 3 2 1', .5, 48, 69, 'lead', pan=86).mel(i['english'], 'D5:3 E5:1 | C5:4 | F5:2 E5:1 D5:1 | E5:4 | A5:2 F5:2 | G5:3 E5:1 | G#4:2 B4:2 | E5:4', 66).dr({'P': 'o...............'}, .25, 52)
    T.sec(C).pad(i['strings'], 54, 48, 74, n=4).pad(i['ooh'], 50, 57, 76, 'far').ost(i['harp'], '0 1 2 3 4 3 2 1', .5, 50, 57, 'lead', pan=80).bass(i['contra'], '0:0:4', 62).mel(i['violin'], M, 74, pan=50).mel(i['cello'], M, 58, -24, 'orch', pan=78).dr({'P': 'o.......o.......'}, .25, 52)
    T.sec('Am Fmaj7 Am E').pad(i['warm'], 46, 48, 70, 'far', swell=-10).ost(i['celesta'], '4 . 2 . 3 . 1 . 2 . . . . . . .', .25, 48, 69, 'lead', pan=86).bass(i['contra'], '0:0:4', 48).mel(i['flute'], '-:4 | A4:1 E5:1 A5:2 | -:4 | G#5:4', 58).wind(.9, 380)
    export(T, OUT + 'night.mp3', rev=3.4, loud=-18)


def ink():
    T = Track('Mürekkep Diyarı', 76)
    M = 'E4:1 B4:1 E5:2 | F5:1 E5:.5 C5:.5 B4:2 | A4:1 B4:.5 C5:.5 E5:1 C5:1 | B4:4 | E4:1 B4:1 E5:2 | A5:1 G5:.5 F5:.5 E5:2 | F5:1 E5:.5 C5:.5 A4:1 F4:1 | E4:4'
    C = 'Em F Am Em Em Am F Em'
    T.sec('E5 E5 F5 E5').pad(i['bowed'], 46, 40, 64, 'far').ost(i['koto'], '0 . . 1 . . 2 . . 1 . . 2 . . .', .25, 62, 52, 'lead', pan=44).wind(.8, 600).dr({'w': '........x.....o.', 'T': 'o...............'}, .25, 52)
    T.sec(C).pad(i['slow'], 40, 45, 67).ost(i['koto'], '0 . 1 . 2 . 3 2 . 1 . 2 . . 1 .', .25, 58, 52, 'lead', pan=44).bass(i['contra'], '0:0:4', 56).mel(i['shaku'], M, 76).dr({'w': 'x.....o...x...o.', 'T': 'x.........o.....'}, .25, 56)
    T.sec(C).pad(i['slow'], 46, 45, 69, n=4).ost(i['shami'], '0 0 1 2 0 0 2 1 0 0 1 2 3 2 1 2', .25, 58, 52, 'lead', pan=40).ost(i['pizz'], '0 . 1 . 2 . 1 .', .5, 56, 52).bass(i['contra'], '0:0:1.5 1.5:0:1.5 3:7:1', 66).mel(i['violin'], M, 74, pan=70).mel(i['shaku'], '-:12 E5:1 G5:1 B5:2 | -:12 B4:4', 66).dr({'w': 'x..x..x...x.x.o.', 'T': 'X.....x...x.....', 't': '............x.xx'}, .25, 64)
    T.sec('Am Em F Em Am Em F B').pad(i['choir'], 50, 52, 74, 'far').ost(i['harp'], '0 1 2 3 4 3 2 1', .5, 52, 52, 'lead', pan=80).bass(i['cello'], '0:12:4', 56).mel(i['pan'], 'C5:2 E5:2 | B4:4 | A4:1 C5:1 F5:2 | E5:4 | C5:1 E5:1 A5:2 | G5:2 E5:2 | F5:1 E5:1 C5:1 A4:1 | B4:2 D#5:2', 72).rise(4, .5)
    T.sec(C).pad(i['strings'], 60, 45, 72, n=4).ost(i['shami'], '0 0 1 2 0 0 2 1 0 0 1 2 3 2 1 2', .25, 62, 52, 'lead', pan=40).bass(i['contra'], '0:0:1.5 1.5:0:1.5 3:7:1', 74).mel(i['shaku'], M, 80).mel(i['strings'], M, 72, bus='lead', pan=74).dr({'w': 'x..x..x...x.x.o.', 'T': 'X..x..x.X.x.x...', 't': '......x.....x.xx', 'P': 'X...............'}, .25, 72).boom(0, 16)
    T.sec('E5 F5 E5 E5').pad(i['bowed'], 44, 40, 64, 'far').ost(i['koto'], '2 . . 1 . . 0 . . . . . . . . .', .25, 56, 52, 'lead', pan=44).wind(.8, 600)
    export(T, OUT + 'ink.mp3', loud=-16.5)


def isles():
    T = Track('Eğik Adalar', 112)
    M = 'F4:1 C5:1 F5:2 | E5:1.5 D5:.5 C5:2 | B4:1 C5:.5 D5:.5 G5:2 | E5:4 | F4:1 C5:1 F5:2 | A5:1.5 G5:.5 E5:2 | D5:1 E5:.5 G5:.5 B5:1 G5:1 | C6:4'
    C = 'F C G Am F Am G C'
    K = '0 1 2 3 1 2'
    T.sec('Fadd9 G Fadd9 G').ost(i['kalimba'], K, .5, 64, 60, 'lead', pan=40).ost(i['marimba'], '0 2 1 3', .75, 56, 48, pan=88).pad(i['halo'], 38, 55, 74, 'far')
    T.sec(C).ost(i['marimba'], '0 1 2 1 3 1 2 1', .5, 64, 53, pan=88).ost(i['kalimba'], K, .5, 58, 65, 'lead', pan=40).pad(i['slow'], 44, 53, 74).bass(i['bass'], '0:0:1.5 1.5:0:1.5 3:7:1', 62, 29).mel(i['vibes'], M, 80, 0).dr({'s': 'x.o.x.o.x.o.x.oo', 'w': '...o......o.....'}, .25, 54)
    T.sec(C).ost(i['marimba'], '0 1 2 1 3 1 2 1', .5, 66, 53, pan=88).ost(i['glock'], '0 . 2 . 3 . 1 .', .5, 46, 77, 'lead', pan=40).pad(i['strings'], 54, 53, 76, n=4).bass(i['bass'], '0:0:1.5 1.5:0:1.5 3:7:1', 70, 29).mel(i['flute'], M, 80).mel(i['recorder'], M, 62, 12).dr({'s': 'x.o.x.o.x.o.x.oo', 'b': 'x..x..x...x.x...', 'g': '....x..x......x.', 'B': 'X.......x.......'}, .25, 60)
    T.sec('Dm Am G F Dm Am G G').pad(i['ooh'], 56, 55, 76, 'far').ost(i['harp'], '0 1 2 3 4 5 4 3', .25, 50, 50, 'lead', pan=80).bass(i['contra'], '0:0:4', 62).mel(i['clarinet'], 'D5:2 F5:2 | E5:3 C5:1 | B4:2 D5:2 | C5:4 | F5:2 A5:2 | G5:1 E5:1 C5:2 | D5:4 | G5:4', 72).rise(4, .6)
    s = T.sec(C).ost(i['marimba'], '0 1 2 1 3 1 2 1', .5, 70, 53, pan=88).ost(i['pizz'], '0 1 2 3', .5, 62, 53).pad(i['strings'], 66, 53, 79, n=4).pad(i['ooh'], 60, 57, 77, 'far').bass(i['bass'], '0:0:1.5 1.5:0:1.5 3:7:1', 78, 29).mel(i['strings'], M, 86).mel(i['horn'], M, 74, harm=1).mel(i['vibes'], M, 66, 12)
    s.dr({'s': 'xoxoxoxoxoxoxoxo', 'b': 'x..x..x...x.x...', 'g': '....x..x......x.', 'B': 'X...x...X...x...', 'S': '....x.......x...', 'c': 'x' + '.' * 63}, .25, 66)
    s = T.sec(C.replace('G C', 'G F')).ost(i['kalimba'], K, .5, 62, 60, 'lead', pan=40).ost(i['marimba'], '0 2 1 3', .75, 58, 48, pan=88).pad(i['halo'], 42, 55, 74, 'far').mel(i['celesta'], M.replace('C6:4', 'A5:4'), 60)
    export(T, OUT + 'isles.mp3', loud=-16.5)


def yggrath():
    T = Track('Kök Kral', 132)
    R = '0 . 0 0 2 . 0 . 0 0 . 1 . 0 2 1'
    M = 'D4:1 A4:1 D5:2 | C5:.5 D5:.5 F5:1 D5:2 | G4:1 Bb4:1 D5:2 | C5:1 Bb4:1 A4:2 | D4:1 A4:1 D5:2 | F5:.5 G5:.5 A5:1 F5:2 | E5:1 C5:1 D5:1 Bb4:1 | A4:4'
    C = 'Dm Dm Gm Am Dm F Bb A'
    T.sec('Dm Dm Dm Dm').ost(i['contra'], '0 . . . 0 . . . 0 . . . 0 0 0 .', .25, 82, 38, 'low').dr({'T': 'X.....x.x.....xx', 'M': '....x.....x.x...'}, .25, 86).mel(i['bassoon'], 'D2:4 | -:4 | F2:2 E2:2 | D2:4', 84).wind(1, 260).boom(0, 8).rise(4, .8)
    s = T.sec(C).ost(i['strings'], R, .25, 74, 50, gate=.6).bass(i['contra'], '0:0:.5 .75:0:.5 1.5:0:.5 2:0:1 3:7:1', 88).mel(i['horn'], M, 90).mel(i['trombone'], M, 72, -12).dr({'T': 'X..x..x.X.x.x.xx', 'M': '..x...x...x...x.', 'P': 'X.......X.......', 'k': 'x.xx.xx.x.xx.xx.'}, .25, 88).boom(0, 16)
    s = T.sec(C).ost(i['strings'], R, .25, 80, 50, gate=.6).ost(i['pan'], '3 . 4 . 5 . 4 .', .5, 62, 62, 'lead', pan=86).pad(i['choir'], 74, 53, 74, 'far').bass(i['tuba'], '0:12:2 2:12:2', 74).bass(i['contra'], '0:0:.5 .75:0:.5 1.5:0:.5 2:0:1 3:7:1', 90).mel(i['brass'], M, 92, harm=1).mel(i['strings'], M, 82, 12).dr({'T': 'X..x..x.X.x.x.xx', 'M': '..x...x...x...x.', 'P': 'X...x...X...x...', 'k': 'x.xx.xx.x.xx.xx.', 'c': 'X' + '.' * 63}, .25, 92).boom(0, 8, 16, 24).roll(2, 40, 110)
    T.sec('Bb Bb Gm Gm Eb Eb A A').pad(i['trem'], 62, 46, 70, swell=26).pad(i['ooh'], 62, 55, 74, 'far', swell=14).bass(i['contra'], '0:0:4', 74).mel(i['shaku'], 'D5:3 F5:1 | D5:4 | D5:2 Bb4:2 | G4:4 | G4:2 Bb4:2 | Eb5:4 | C#5:2 E5:2 | A5:4', 80).dr({'T': 'X.......x.......', 'M': '......x.......x.'}, .25, 74).roll(8, 20, 112, 'P').rise(8, 1.2)
    s = T.sec('Dm Dm Bb C Dm F Bb A').ost(i['strings'], '0 0 2 0 1 0 2 0 0 0 2 0 3 2 1 0', .25, 86, 50, gate=.6).pad(i['choir'], 86, 53, 77, 'far', n=4).bass(i['contra'], '0:0:.5 .5:0:.5 1:0:.5 1.5:0:.5 2:0:.5 2.5:0:.5 3:7:1', 92).mel(i['brass'], A.replace('A4:3 C#5:1', 'A4:4'), 96).mel(i['trumpet'], A.replace('A4:3 C#5:1', 'A4:4'), 88, pan=76).mel(i['strings'], A.replace('A4:3 C#5:1', 'A4:4'), 88, 12, pan=48)
    s.dr({'T': 'X.xxX.xxX.xxX.xx', 'M': '..x...x...x...x.', 'P': 'X...x...X...x.x.', 'c': 'X' + '.' * 31, 'S': '....X.......X..o', 'k': 'x.xx.xx.x.xx.xx.'}, .25, 94).boom(0, 8, 16, 24)
    T.sec('Dm Dm Bb A').ost(i['strings'], R, .25, 78, 50, gate=.6).bass(i['contra'], '0:0:.5 .75:0:.5 1.5:0:.5 2:0:1 3:7:1', 88).mel(i['horn'], 'D4:1 A4:1 D5:2 | A4:4 | F5:2 D5:2 | E5:4', 88).dr({'T': 'X..x..x.X.x.x.xx', 'M': '..x...x...x...x.', 'P': 'X.......X.......'}, .25, 88)
    finale(T)
    export(T, OUT + 'boss_yggrath.mp3', loud=-14)


def sarhazar():
    T = Track('Kumun Altındaki', 138, 7)
    M = 'E5:1.5 F5:.5 G#5:1 F5:1 E5:3 | F5:1 E5:.5 D5:.5 C5:1 B4:1 A4:3 | C5:1.5 B4:.5 A4:1 C5:1 E5:3 | G#4:1 A4:.5 B4:.5 C5:1 B4:1 E4:3'
    M2 = 'E4:2 B4:2 E5:3 | A5:1.5 G#5:.5 F5:1 E5:1 F5:3 | C5:2 E5:2 F5:1 E5:2 | D5:1 B4:1 G#4:2 E4:3'
    C = 'E F Am E'
    g = {'b': 'x..xx.x.x.x.xx', 'g': '..x..x...x.x..', 'T': 'X...x...X.x...', 'j': '..x...x...x...'}
    T.sec('E5 E5 F5 E5').pad(i['bowed'], 50, 40, 64, 'far').mel(i['shanai'], 'E5:4 F5:.5 E5:.5 D5:2 | E5:7 | F5:2 G#5:2 A5:1 G#5:2 | E5:7', 70).dr({'T': 'X.....x.......', 'b': '........x.x.xx'}, .5, 72).wind(1.6, 1100).rise(7, .8)
    T.sec(C + ' ' + C).ost(i['dulcimer'], '0 1 2 0 1 2 3 2 1 2 0 1 2 1', .5, 72, 52, 'lead', pan=44).bass(i['contra'], '0:0:1.5 2:0:1.5 4:0:1 5:7:1 6:0:1', 86).pad(i['strings'], 50, 47, 69).mel(i['nylon'], M, 88).mel(i['oboe'], '-:28 ' + M, 76).dr(g, .5, 80).boom(0, 28)
    s = T.sec(C + ' ' + C).ost(i['strings'], '0 0 1 0 2 0 1 0 2 0 1 0 2 1', .5, 78, 52, gate=.6).bass(i['contra'], '0:0:1.5 2:0:1.5 4:0:1 5:7:1 6:0:1', 90).bass(i['trombone'], '0:12:4 4:12:3', 74, bus='orch').mel(i['strings'], M + ' ' + M, 90, harm=1).mel(i['shanai'], '-:28 ' + M, 66, 0).pad(i['choir'], 66, 52, 74, 'far')
    s.dr({**g, 'P': 'X.......X.....', 'c': 'X' + '.' * 55, 's': 'xoxoxoxoxoxoxo'}, .5, 86).boom(0, 14, 28, 42)
    T.sec('Am Am F F Dm Dm E E').pad(i['trem'], 60, 47, 70, swell=28).bass(i['contra'], '0:0:7', 76).mel(i['english'], 'A4:2 C5:2 E5:3 | D5:2 C5:2 A4:3 | F5:2 E5:2 C5:3 | A4:7 | D5:2 F5:2 A5:3 | F5:2 E5:2 D5:3 | E5:4 D5:3 | G#5:7', 78).dr({'T': 'X.......x.....', 'g': '..x..x...x.x..'}, .5, 72).wind(1.6, 1000).roll(7, 20, 110, 'P').rise(7, 1.3)
    s = T.sec(C + ' ' + C).ost(i['strings'], '0 0 1 0 2 0 1 0 2 0 1 0 2 1', .5, 84, 52, gate=.6).bass(i['contra'], '0:0:1 1:0:1 2:0:1 3:0:1 4:0:1 5:7:1 6:0:1', 92).pad(i['choir'], 82, 52, 76, 'far', n=4).mel(i['brass'], M2 + ' ' + M2, 94).mel(i['strings'], M2 + ' ' + M2, 86, 12).ost(i['dulcimer'], '0 1 2 0 1 2 3 2 1 2 0 1 2 1', .5, 60, 64, 'lead', pan=36)
    s.dr({'T': 'X.x.X.x.X.x.xx', 'M': '..x...x...x..x', 'P': 'X...X...X..x..', 'c': 'X' + '.' * 27, 'S': '....X.......X.', 'b': 'x..xx.x.x.x.xx', 'j': 'x.x.x.x.x.x.x.'}, .5, 92).boom(0, 14, 28, 42)
    T.sec('E F').ost(i['dulcimer'], '0 1 2 0 1 2 3 2 1 2 0 1 2 1', .5, 72, 52, 'lead', pan=44).bass(i['contra'], '0:0:1.5 2:0:1.5 4:0:1 5:7:1 6:0:1', 86).dr(g, .5, 80).mel(i['shanai'], 'E5:7 | F5:4 E5:3', 64)
    finale(T)
    export(T, OUT + 'boss_sarhazar.mp3', loud=-14)


def vhalgrim():
    T = Track('Ayaz Ejderi', 156, 3)
    M = 'B4:1 F#5:1 B5:1 | A5:2 G5:1 | F#5:3 | E5:1 D5:1 C#5:1 | D5:1 F#5:1 B5:1 | C#6:2 B5:1 | A5:3 | F#5:3 | G5:1 B5:1 D6:1 | C#6:2 A5:1 | B5:2 F#5:1 | D5:3 | E5:1 G5:1 B5:1 | A5:1 G5:1 E5:1 | F#5:3 | A#4:1 C#5:1 F#5:1'
    C = 'Bm G D A Bm A D F# G A Bm Bm Em Em F# F#'
    k = '4 3 2 3 1 2'
    T.sec('Bm Bm G G Em Em F# F#').ost(i['celesta'], k, .5, 60, 71, 'lead', pan=86).pad(i['slow'], 48, 47, 71, swell=16).wind(2, 1500).mel(i['ooh'], 'B4:3 | F#5:3 | D5:3 | B4:3 | E5:3 | G5:3 | F#5:3 | A#4:3', 66, bus='far').dr({'P': 'o.....'}, .5, 58).rise(6, .9)
    s = T.sec(C).ost(i['strings'], '0 1 2 1 3 2', .5, 72, 47, gate=.7).ost(i['glock'], '. . 2 . 3 .', .5, 48, 71, 'lead', pan=86).bass(i['contra'], '0:0:1 1:7:1 2:7:1', 82).mel(i['strings'], M, 86).mel(i['horn'], M, 74, -12).dr({'T': 'X...x.X.x.x.', 'P': 'X.....x.....', 's': 'x.o.o.x.o.o.'}, .5, 80).boom(0, 24)
    s = T.sec(C).ost(i['strings'], '0 1 2 1 3 2', .5, 78, 47, gate=.7).pad(i['choir'], 78, 54, 76, 'far', n=4).bass(i['contra'], '0:0:1 1:7:1 2:7:1', 88).bass(i['tuba'], '0:12:3', 68).mel(i['trumpet'], M, 86).mel(i['strings'], M, 88, 12, pan=48).mel(i['horn'], M, 82, harm=1).dr({'T': 'X.x.x.X.x.xx', 'P': 'X...x.X...x.', 'c': 'X' + '.' * 47, 's': 'x.o.o.x.o.o.', 'S': '....x.....x.'}, .5, 88).boom(0, 12, 24, 36)
    T.sec('Em Em Bm Bm G G F# F#').pad(i['trem'], 56, 52, 76, swell=30).ost(i['celesta'], k, .5, 56, 71, 'lead', pan=86).bass(i['contra'], '0:0:3', 70).mel(i['violin'], 'B5:3 | G5:2 E5:1 | F#5:3 | D5:3 | B5:2 D6:1 | B5:3 | A#5:3 | C#6:3', 80).wind(2, 1500).roll(6, 20, 110, 'P').rise(12, 1.3)
    s = T.sec(C).ost(i['strings'], '0 1 2 3 2 1', .5, 84, 47, gate=.7).pad(i['choir'], 88, 54, 78, 'far', n=4).ost(i['glock'], '4 . 3 . 5 .', .5, 52, 71, 'lead', pan=86).bass(i['contra'], '0:0:.5 .5:0:.5 1:7:1 2:7:1', 92).bass(i['trombone'], '0:12:3', 76, bus='orch').mel(i['brass'], M, 92).mel(i['strings'], M, 92, 12, pan=50).mel(i['trumpet'], M, 82, harm=1, pan=78)
    s.dr({'T': 'X.xxx.X.xxxx', 'M': '..x...x...x.', 'P': 'X...x.X...x.', 'c': 'X' + '.' * 23, 'S': '....X.....X.', 's': 'xoxoxoxoxoxo'}, .5, 92).boom(0, 12, 24, 36)
    T.sec('Bm Bm G F#').ost(i['celesta'], k, .5, 60, 71, 'lead', pan=86).pad(i['strings'], 62, 47, 71).bass(i['contra'], '0:0:3', 78).dr({'P': 'X.....', 'T': 'x...x.'}, .5, 76).wind(2, 1500)
    finale(T)
    export(T, OUT + 'boss_vhalgrim.mp3', loud=-14, rev=3.2)


def morvenna():
    T = Track('Fısıltı Kraliçesi', 126, 5)
    M = 'C#5:1.5 B#4:.5 C#5:1 E5:1 D#5:1 | C#5:1 B4:1 A4:3 | F#4:1 A4:1 C#5:1.5 B#4:.5 A4:1 | G#4:5 | C#5:1 G#5:1 C#6:1.5 B5:.5 G#5:1 | A5:1.5 G#5:.5 F#5:1 C#5:2 | D#5:1 F#5:1 A5:1 G#5:1 F#5:1 | G#5:5'
    C = 'C#m A F#m G# C#m F#m D#dim G#'
    st = '0 . 2 0 . 1 . 2 1 .'
    T.sec('C#m C#m A G#').ost(i['marimba'], st, .5, 66, 49, 'lead', pan=44).pad(i['ooh'], 50, 56, 73, 'far').mel(i['bassoon'], 'C#3:3 D#3:1 E3:1 | D#3:2 C#3:3 | A2:2 C#3:3 | G#2:5', 78).dr({'w': 'x..o..x.o.', 'T': 'x.........'}, .5, 60).wind(.8, 420)
    T.sec(C).ost(i['pizz'], st, .5, 70, 49).ost(i['marimba'], '3 . 4 . 3 . 5 . 4 .', .5, 56, 49, 'lead', pan=86).bass(i['contra'], '0:0:2 3:7:1 4:0:1', 78).mel(i['clarinet'], M, 84).mel(i['bassoon'], M, 66, -24).dr({'w': 'x..o..x.o.', 'T': 'X.....x...', 'k': '...x....xx', 's': 'x.o.x.o.x.'}, .5, 74).boom(0, 20)
    s = T.sec(C).ost(i['strings'], '0 2 1 2 0 2 1 2 3 2', .5, 74, 49, gate=.6).pad(i['choir'], 72, 54, 75, 'far').bass(i['contra'], '0:0:2 2:0:1 3:7:1 4:0:1', 88).mel(i['strings'], M, 86).mel(i['oboe'], M, 74, harm=1).mel(i['celesta'], M, 58, 12).dr({'T': 'X..x..X.x.', 'k': '...x....xx', 'P': 'X.....x...', 'c': 'X' + '.' * 39, 'j': '..x...x..x'}, .5, 84).boom(0, 10, 20, 30)
    T.sec('A A E E F#m F#m G# G#').pad(i['goblin'], 44, 52, 74, 'far').pad(i['trem'], 54, 50, 74, swell=30).bass(i['cello'], '0:12:5', 66).mel(i['synvox'], 'E5:3 C#5:2 | A4:5 | B4:2 G#4:3 | E5:5 | A5:3 F#5:2 | C#5:5 | B#4:2 D#5:3 | G#5:5', 72).ost(i['marimba'], '0 . . 1 . . 2 . . .', .5, 54, 61, 'lead', pan=86).dr({'P': 'o.........'}, .5, 60).roll(5, 20, 110, 'P').rise(10, 1.3)
    s = T.sec(C).ost(i['strings'], '0 2 1 2 0 2 1 2 3 2', .5, 82, 49, gate=.6).pad(i['organ'], 60, 49, 73, 'orch', n=4).pad(i['choir'], 86, 54, 78, 'far', n=4).bass(i['contra'], '0:0:1 1:0:1 2:0:1 3:7:1 4:0:1', 92).bass(i['tuba'], '0:12:3 3:12:2', 74).mel(i['brass'], M, 92).mel(i['strings'], M, 90, 12, pan=48).mel(i['trumpet'], M, 78, harm=1, pan=78)
    s.dr({'T': 'X.xx.xX.xx', 'M': '..x..x..x.', 'P': 'X..x..X...', 'c': 'X' + '.' * 19, 'S': '....X...X.', 'k': 'x..x..x.xx'}, .5, 90).boom(0, 10, 20, 30)
    T.sec('C#m A G#').ost(i['marimba'], st, .5, 66, 49, 'lead', pan=44).bass(i['contra'], '0:0:2 3:7:1 4:0:1', 76).pad(i['ooh'], 52, 56, 73, 'far').dr({'w': 'x..o..x.o.', 'T': 'X.....x...'}, .5, 70)
    finale(T)
    export(T, OUT + 'boss_morvenna.mp3', loud=-14)


def ignarok():
    T = Track('Kül Devi', 104)
    M = 'C4:1 G4:1 C5:2 | Eb5:1.5 D5:.5 C5:1 Bb4:1 | Ab4:1 C5:1 Eb5:2 | D5:2 B4:2 | C4:1 G4:1 C5:2 | F5:1.5 Eb5:.5 D5:1 C5:1 | Ab5:1 G5:.5 F5:.5 Eb5:1 D5:1 | G5:4'
    C = 'Cm Cm Ab G Cm Fm Ab G'
    P5 = 'C5 C5 Ab5 G5 C5 F5 Ab5 G5'
    rf = '0 . . 0 . . 0 . 0 . 1 . 0 . . .'
    T.sec('C5 C5 C5 G5').ost(i['contra'], '0 . . . . . 0 . 0 . . . . . . .', .25, 90, 36, 'low').dr({'T': 'X.......X.......', 'l': '....X.......X...', 'P': 'X.......X.......'}, .25, 94).mel(i['tuba'], 'C2:4 | Eb2:2 D2:2 | C2:4 | G1:4', 92, bus='low').wind(1.4, 200).boom(0, 4, 8, 12).rise(4, 1)
    s = T.sec(P5).ost(i['dist'], rf, .25, 74, 36, 'orch', gate=1.6, pan=30).ost(i['overdrive'], rf, .25, 72, 36, 'orch', gate=1.6, pan=98).bass(i['bass'], '0:0:.7 .75:0:.7 1.5:0:.5 2:0:.5 2.5:7:.5 3:0:1', 92)
    s.mel(i['trombone'], M, 92, -12).mel(i['horn'], M, 90).dr({'B': 'X..x..x.X..x....', 'S': '........X.......', 'T': 'X.......X.....xx', 'l': '....x.......x...', 'c': 'X' + '.' * 63}, .25, 92).boom(0, 8, 16, 24)
    s = T.sec(C).ost(i['strings'], '0 0 1 0 2 0 1 0 3 0 2 0 1 0 2 0', .25, 78, 48, gate=.6).ost(i['dist'], rf, .25, 66, 36, 'orch', gate=1.6, pan=30).pad(i['choir'], 82, 51, 75, 'far', n=4).bass(i['contra'], '0:0:.7 .75:0:.7 1.5:0:.5 2:0:.5 2.5:7:.5 3:0:1', 94).mel(i['brass'], M, 96, harm=1).mel(i['strings'], M, 88, 12).dr({'B': 'X..x..x.X..x..x.', 'S': '....X.......X...', 'T': 'X..x..x.X.x.x.xx', 'l': '..x...x...x...x.', 'c': 'X' + '.' * 31, 'P': 'X.......X.......'}, .25, 94).boom(0, 8, 16, 24).roll(1, 60, 110)
    T.sec('Fm Fm Cm Cm Ab Ab G G').pad(i['trem'], 62, 48, 70, swell=30).pad(i['synvox'], 54, 53, 74, 'far', swell=16).bass(i['contra'], '0:0:4', 80).mel(i['english'], 'Ab4:3 C5:1 | F5:4 | Eb5:2 D5:2 | C5:4 | C5:2 Eb5:2 | Ab5:4 | G5:2 F5:2 | D5:4', 78).heart(2, .9).roll(8, 20, 114, 'T').rise(8, 1.4)
    s = T.sec(C).ost(i['strings'], '0 0 1 0 2 0 1 0 3 0 2 0 1 0 2 0', .25, 86, 48, gate=.6).ost(i['dist'], '0 0 . 0 0 . 0 0 . 0 0 . 0 . 1 .', .25, 76, 36, 'orch', gate=1.2, pan=30).ost(i['overdrive'], '0 0 . 0 0 . 0 0 . 0 0 . 0 . 1 .', .25, 72, 36, 'orch', gate=1.2, pan=98).pad(i['choir'], 90, 51, 77, 'far', n=4).bass(i['bass'], '0:0:.5 .75:0:.5 1.5:0:.5 2.25:0:.5 3:0:.5 3.5:7:.5', 96)
    s.mel(i['brass'], M, 98).mel(i['trumpet'], M, 92, pan=78).mel(i['trombone'], M, 88, -12).mel(i['strings'], M, 88, 12, pan=48).dr({'B': 'XxX.x.X.XxX.x.X.', 'S': '....X.......X.oo', 'T': 'X.xxX.xxX.xxX.xx', 'l': 'x...x...x...x...', 'c': 'X' + '.' * 15, 'P': 'X...x...X...x...'}, .25, 96).boom(0, 4, 8, 12, 16, 20, 24, 28)
    T.sec('C5 C5 Ab5 G5').ost(i['dist'], rf, .25, 72, 36, 'orch', gate=1.6, pan=30).ost(i['overdrive'], rf, .25, 70, 36, 'orch', gate=1.6, pan=98).bass(i['bass'], '0:0:.7 .75:0:.7 1.5:0:.5 2:0:1 3:0:1', 90).dr({'B': 'X..x..x.X..x....', 'S': '........X.......', 'T': 'X.......X.....xx', 'l': '....x.......x...'}, .25, 92).boom(0, 8)
    finale(T)
    export(T, OUT + 'boss_ignarok.mp3', {'orch': .8}, loud=-14)


def nyxaal():
    T = Track('Sayfanın Altındaki', 124)
    M = 'F#4:1 C#5:1 F#5:2 | G5:1 F#5:.5 E5:.5 D5:2 | D5:1.5 C#5:.5 B4:2 | F#4:4 | F#4:1 C#5:1 F#5:2 | B5:1.5 A5:.5 G5:1 F#5:1 | D5:1 G5:1 F#5:1 D5:1 | C#5:4'
    C = 'F#m G Bm F#m F#m Bm G F#'
    ac = [18, 0, 0, 14, 0, 0, 14, 0, 18, 0, 0, 14, 0, 0, 12, 0]
    T.sec('F#5 G5 D5 C#5').ost(i['piano'], '0 . . 0 . . 1 . . . . . . . . .', .25, 82, 30, 'low').pad(i['bowed'], 52, 42, 66, 'far').mel(i['contra'], 'F#2:4 | G2:4 | D2:4 | C#2:4', 76, bus='low').wind(1.2, 300).dr({'T': 'X...............', 'w': '..........x..o..'}, .25, 74).boom(0, 8).rise(4, .8)
    T.sec(C).ost(i['strings'], '0 0 0 1 0 0 2 0 0 0 0 1 0 0 2 1', .25, 66, 42, gate=.6, acc=ac).ost(i['koto'], '3 . . 4 . . 5 . 4 . . 3 . . . .', .25, 64, 54, 'lead', pan=84).bass(i['contra'], '0:0:.7 .75:0:.7 1.5:0:.5 2:0:.7 2.75:0:.7 3.5:0:.5', 84).mel(i['shaku'], M, 84).mel(i['cello'], M, 72, -12, 'orch').dr({'T': 'X..x..x.X..x..x.', 'w': '......x.......xx', 'M': '............x.x.'}, .25, 80).boom(0, 16)
    s = T.sec(C).ost(i['strings'], '0 0 0 1 0 0 2 0 0 0 0 1 0 0 2 1', .25, 74, 54, gate=.6, acc=ac).ost(i['piano'], '0 . . 0 . . 0 . 0 . . 0 . . 0 .', .25, 70, 30, 'low').pad(i['choir'], 74, 52, 74, 'far').bass(i['contra'], '0:0:.7 .75:0:.7 1.5:0:.5 2:0:.7 2.75:0:.7 3.5:0:.5', 90).mel(i['horn'], M, 88).mel(i['strings'], M, 86, 12).mel(i['trombone'], M, 78, -12).dr({'T': 'X..x..x.X..x..x.', 'M': '...x..x....x..xx', 'P': 'X.......X.......', 'c': 'X' + '.' * 63, 'S': '......x.......x.'}, .25, 88).boom(0, 8, 16, 24)
    T.sec('G G Em Em Bm Bm C# C#').pad(i['trem'], 58, 47, 71, swell=30).ost(i['harp'], '0 1 2 3 4 5 6 5', .25, 50, 47, 'lead', pan=84).bass(i['contra'], '0:0:4', 74).mel(i['violin'], 'D5:3 B4:1 | G4:4 | E5:2 G5:2 | B5:4 | F#5:2 D5:2 | B4:4 | E#5:2 G#5:2 | C#6:4', 78).heart(2, .7).roll(8, 18, 112, 'P').rise(8, 1.3)
    s = T.sec(C).ost(i['strings'], '0 0 1 0 0 2 0 0 0 0 1 0 0 2 3 2', .25, 84, 54, gate=.6, acc=ac).pad(i['choir'], 88, 52, 77, 'far', n=4).pad(i['organ'], 52, 47, 71, 'orch').bass(i['contra'], '0:0:.5 .75:0:.5 1.5:0:.5 2:0:.5 2.75:0:.5 3.5:0:.5', 94).mel(i['brass'], M, 96, harm=1).mel(i['trumpet'], M, 86, pan=78).mel(i['strings'], M, 90, 12, pan=48)
    s.dr({'T': 'X..X..x.X..X..xx', 'M': '..x..x..x.x..x.x', 'P': 'X..x..x.X..x..x.', 'c': 'X' + '.' * 31, 'S': '....X.......X...', 'k': 'x.xx.xx.x.xx.xx.'}, .25, 92).boom(0, 8, 16, 24)
    T.sec('F#5 G5 F#5 F#5').ost(i['strings'], '0 0 0 1 0 0 1 0 0 0 0 1 0 0 1 1', .25, 66, 42, gate=.6, acc=ac).bass(i['contra'], '0:0:.7 .75:0:.7 1.5:0:.5 2:0:2', 84).dr({'T': 'X..x..x.X..x..x.', 'w': '......x.......xx'}, .25, 80)
    finale(T)
    export(T, OUT + 'boss_nyxaal.mp3', loud=-14)


def oktaron():
    T = Track('Üç Yüzlü Mimar', 144)
    M = 'A4:1 E5:1 A5:2 | G5:.5 A5:.5 G5:.5 E5:.5 D5:2 | F5:1 E5:.5 D5:.5 C5:1 A4:1 | B4:4 | A4:1 E5:1 A5:2 | C6:1 B5:.5 A5:.5 G5:1 E5:1 | F5:1 A5:1 C6:1 B5:1 | A5:4'
    C = 'Am G F E Am C F Am'
    # 2B: kare dalga
    s = T.sec(C).mel(i['square'], M, 70).ost(i['square'], '0 1 2 1', .25, 42, 57, 'orch', gate=.5, pan=92).bass(i['saw'], '0:12:.4 .5:12:.4 1:12:.4 1.5:12:.4 2:12:.4 2.5:12:.4 3:12:.4 3.5:19:.4', 66, 33).dr({'B': 'X.......X.......', 'S': '....X.......X...', 'h': 'x.o.x.o.x.o.x.o.'}, .25, 74)
    s.boom(0).rise(2, .7)
    # 2.5B: altı sekizlik mallet örgüsü
    s = T.sec(C + ' ' + C, 3).ost(i['marimba'], '0 1 2 3 2 1', .5, 72, 57, 'lead', pan=40).ost(i['kalimba'], '3 . 5 4 . 3', .5, 62, 57, 'lead', pan=88).pad(i['ooh'], 60, 55, 74, 'far').bass(i['contra'], '0:0:1.5 1.5:7:1.5', 80).mel(i['vibes'], 'A4:1.5 E5:1.5 | D5:3 | C5:1.5 A4:1.5 | B4:3 | A4:1.5 E5:1.5 | G5:3 | F5:1.5 C5:1.5 | A4:3 | A4:1.5 E5:1.5 | D5:3 | C5:1.5 A4:1.5 | B4:3 | A4:1.5 E5:1.5 | G5:3 | F5:1.5 C5:1.5 | A5:3', 84).dr({'T': 'X..x..', 'b': 'x.xx.x', 's': 'xoxxox'}, .5, 72)
    s.boom(0, 24).rise(3, .9)
    # 3B: tam orkestra
    s = T.sec(C).ost(i['strings'], '0 0 1 0 2 0 1 0 0 0 2 0 3 2 1 0', .25, 80, 57, gate=.6).pad(i['choir'], 80, 55, 76, 'far', n=4).bass(i['contra'], '0:0:.5 .5:0:.5 1:0:.5 1.5:0:.5 2:0:.5 2.5:0:.5 3:7:1', 90).mel(i['brass'], M, 92, harm=1).mel(i['strings'], M, 88, 12).dr({'T': 'X..x..x.X.x.x.xx', 'M': '..x...x...x...x.', 'P': 'X...x...X...x...', 'c': 'X' + '.' * 63, 'S': '....X.......X..o'}, .25, 90).boom(0, 8, 16, 24)
    T.sec('Dm Dm Am Am F F E E').pad(i['trem'], 58, 50, 74, swell=28).ost(i['crystal'], '0 2 1 3', .5, 50, 62, 'lead', pan=84).bass(i['contra'], '0:0:4', 74).mel(i['halo'], 'D5:2 F5:2 | A5:4 | E5:2 C5:2 | A4:4 | A5:2 C6:2 | F5:4 | G#5:2 E5:2 | B5:4', 76).mel(i['square'], '-:16 F5:.5 C5:.5 A4:.5 F4:.5 -:2 | -:4 | E5:.5 B4:.5 G#4:.5 E4:.5 -:2 | -:4', 54).roll(8, 18, 110, 'P').rise(8, 1.2)
    # hepsi birden
    s = T.sec(C).ost(i['strings'], '0 0 1 0 2 0 1 0 0 0 2 0 3 2 1 0', .25, 84, 57, gate=.6).ost(i['marimba'], '0 1 2 3 2 1', .5, 62, 57, 'orch', pan=40).mel(i['square'], M, 60, 12, pan=84).pad(i['choir'], 88, 55, 78, 'far', n=4).bass(i['contra'], '0:0:.5 .5:0:.5 1:0:.5 1.5:0:.5 2:0:.5 2.5:0:.5 3:7:1', 94).bass(i['saw'], '0:12:.4 .5:12:.4 1:12:.4 1.5:12:.4 2:12:.4 2.5:12:.4 3:12:.4 3.5:19:.4', 54, 33, 'orch').mel(i['brass'], M, 94).mel(i['trumpet'], M, 88, pan=76).mel(i['strings'], M, 90, 12, pan=50)
    s.dr({'T': 'X.xxX.xxX.xxX.xx', 'B': 'X...X...X...X...', 'M': '..x...x...x...x.', 'P': 'X...x...X...x.x.', 'c': 'X' + '.' * 31, 'S': '....X.......X.oo', 'h': 'x.x.x.x.x.x.x.x.'}, .25, 92).boom(0, 8, 16, 24)
    s = T.sec(C).ost(i['strings'], '0 1 2 3', .25, 80, 57, gate=.6).pad(i['choir'], 82, 55, 78, 'far', n=4, swell=-14).bass(i['contra'], '0:0:1 1:0:1 2:0:1 3:7:1', 88).mel(i['horn'], M, 86, harm=1).mel(i['vibes'], M, 74, 12).dr({'T': 'X..x..x.X.x.x.xx', 'P': 'X...x...X...x...', 'S': '....X.......X...', 's': 'xoxoxoxoxoxoxoxo'}, .25, 86).boom(0, 16)
    finale(T)
    export(T, OUT + 'boss_oktaron.mp3', loud=-14)


def umbrax():
    T = Track('Dünya Yutan', 80)
    INV = 'D5:1 G4:1 D4:2 | C#4:1.5 D4:.5 Eb4:1 D4:1 | Bb4:1 A4:.5 G4:.5 F4:2 | E4:1 C#4:1 A3:2'
    # 1. açlık
    T.sec('D5 D5 Eb5 D5').heart(2, 1.1).pad(i['bowed'], 48, 38, 62, 'far').pad(i['synvox'], 40, 50, 69, 'far', swell=16).mel(i['contra'], 'D2:4 | Bb1:4 | Eb2:4 | D2:4', 84, bus='low').wind(2.2, 170).rise(4, .8)
    s = T.sec('Dm Dm Bb A').heart(2, 1.1).ost(i['trem'], '0', 4, 60, 50, gate=1).mel(i['trombone'], INV, 82, 0).mel(i['tuba'], INV, 78, -12, 'low').dr({'T': 'X.......x.......', 'P': 'X...............'}, .25, 84).pad(i['choir'], 58, 50, 72, 'far', swell=24).roll(2, 30, 110, 'T').rise(4, 1.2)
    # 2. düzleşen dünya
    T.set_tempo(138)
    M = A.replace('A4:3 C#5:1', 'A4:4')
    s = T.sec('Dm Bb Gm A Dm Gm Bb A').ost(i['strings'], '0 0 0 1 0 0 2 0 0 0 1 0 2 1 0 1', .25, 76, 50, gate=.6).bass(i['contra'], '0:0:.5 .5:0:.5 1:0:.5 1.5:0:.5 2:0:.5 2.5:0:.5 3:1:.5 3.5:0:.5', 90).mel(i['trombone'], INV + ' ' + INV, 90).mel(i['horn'], INV + ' ' + INV, 84, 12).dr({'T': 'X..x..x.X.x.x.xx', 'M': '..x...x...x...x.', 'P': 'X.......X.......', 'c': 'X' + '.' * 63}, .25, 88).boom(0, 8, 16, 24)
    s = T.sec('Dm Bb F C Dm Gm Bb A').ost(i['strings'], '0 0 0 1 0 0 2 0 0 0 1 0 2 1 3 2', .25, 82, 50, gate=.6).pad(i['choir'], 80, 53, 75, 'far', n=4).bass(i['contra'], '0:0:.5 .5:0:.5 1:0:.5 1.5:0:.5 2:0:.5 2.5:0:.5 3:7:1', 92).mel(i['brass'], M, 92).mel(i['strings'], M, 88, 12).dr({'T': 'X..x..x.X.x.x.xx', 'M': '..x...x...x...x.', 'P': 'X...x...X...x...', 'c': 'X' + '.' * 63, 'S': '....X.......X..o'}, .25, 90).boom(0, 8, 16, 24).roll(2, 50, 112)
    # 3. eğilen dünya: org ve koro
    s = T.sec('Dm Eb Dm Eb Gm Ab A A').pad(i['organ'], 74, 45, 74, 'orch', n=4).pad(i['choir'], 88, 53, 77, 'far', n=4).bass(i['organ'], '0:12:4', 76, 26).bass(i['contra'], '0:0:4', 84).mel(i['strings'], 'D6:2 A5:2 | Bb5:2 G5:2 | F5:2 A5:2 | G5:4 | Bb5:2 D6:2 | C6:2 Ab5:2 | A5:2 E5:2 | C#5:2 E5:2', 88).ost(i['harp'], '0 1 2 3 4 5 4 3', .25, 56, 50, 'lead', pan=84).dr({'T': 'X.......x.......', 'P': 'X.......x.x.....', 'c': 'x' + '.' * 63}, .25, 84).boom(0, 4, 8, 12, 16, 20, 24, 28).roll(8, 24, 116, 'P').rise(8, 1.5)
    # 4. dünya yutan
    d = {'T': 'X.xxX.xxX.xxX.xx', 'M': 'x.x...x.x.x...x.', 'P': 'X...x...X...x.x.', 'c': 'X' + '.' * 31, 'S': '....X.......X.oo', 'B': 'X...X...X...X...', 'k': 'x.xx.xx.x.xx.xx.'}
    s = T.sec('Dm Bb F C Dm Gm Bb A').ost(i['strings'], '0 0 1 0 2 0 1 0 3 0 2 0 1 0 2 0', .25, 88, 50, gate=.6).pad(i['choir'], 96, 53, 79, 'far', n=4).pad(i['organ'], 56, 45, 72, 'orch').bass(i['contra'], '0:0:.5 .5:0:.5 1:0:.5 1.5:0:.5 2:0:.5 2.5:0:.5 3:7:1', 96).bass(i['tuba'], '0:12:2 2:12:2', 82).mel(i['brass'], M, 98).mel(i['trumpet'], M, 92, pan=78).mel(i['strings'], M, 92, 12, pan=48).mel(i['horn'], M, 86, harm=1).dr(d, .25, 94).boom(0, 4, 8, 12, 16, 20, 24, 28)
    s = T.sec('F C Dm Bb F C Gm A').ost(i['strings'], '0 0 1 0 2 0 1 0 3 0 2 0 1 0 2 0', .25, 88, 53, gate=.6).pad(i['choir'], 96, 53, 79, 'far', n=4).bass(i['contra'], '0:0:.5 .5:0:.5 1:0:.5 1.5:0:.5 2:0:.5 2.5:0:.5 3:7:1', 96).bass(i['trombone'], '0:12:4', 80, bus='orch').mel(i['brass'], B, 98).mel(i['trumpet'], B, 90, pan=78).mel(i['strings'], B, 92, 12, pan=48).dr(d, .25, 94).boom(0, 4, 8, 12, 16, 20, 24, 28)
    T.sec('Dm Eb Dm A').ost(i['strings'], '0 0 0 1 0 0 2 0 0 0 1 0 2 1 0 1', .25, 80, 50, gate=.6).bass(i['contra'], '0:0:.5 .5:0:.5 1:0:.5 1.5:0:.5 2:0:.5 2.5:0:.5 3:1:.5 3.5:0:.5', 92).mel(i['trombone'], INV, 92).mel(i['tuba'], INV, 88, -12, 'low').dr({'T': 'X..x..x.X.x.x.xx', 'P': 'X.......X.......', 'M': '..x...x...x...x.'}, .25, 90).boom(0, 8)
    finale(T)
    export(T, OUT + 'boss_umbrax.mp3', loud=-13.5, rev=3)


def gulyabani():
    # 9/8 aksak (2+2+2+3): fenerin ağır adımları, klarnet ve kanun
    T = Track('Fenerli Dev', 216, 9)
    M = 'G4:2 Bb4:2 D5:2 C5:1 Bb4:1 A4:1 | Bb4:2 A4:2 G4:2 F#4:3 | G4:2 D5:2 Eb5:2 D5:1 C5:1 Bb4:1 | A4:6 D4:3 | Eb5:2 D5:2 C5:2 Bb4:1 C5:1 D5:1 | C5:2 Bb4:2 A4:2 G4:3 | F#4:2 A4:2 C5:2 Eb5:1 D5:1 C5:1 | D5:9'
    M2 = 'D5:4 G5:2 F#5:3 | G5:2 F5:2 Eb5:2 D5:3 | C5:4 Eb5:2 D5:3 | Bb4:2 A4:2 G4:2 F#4:3 | G5:4 Bb5:2 A5:3 | G5:2 F5:2 Eb5:2 C5:3 | D5:2 Eb5:2 F#5:2 A5:3 | G5:9'
    C, C2 = 'Gm D Gm D Cm Gm D7 Gm', 'Gm Eb Cm D Gm Eb D7 Gm'
    k = {'T': 'X.x.X.x..', 'b': 'x..xx.x.x', 'g': '..x...xx.', 'j': 'x.x.x.x.x'}
    T.sec('Gm Gm Eb D').pad(i['bowed'], 46, 43, 67, 'far').mel(i['bassoon'], 'G2:6 D3:3 | G2:4 A2:2 Bb2:3 | Eb3:6 D3:3 | D2:9', 84).mel(i['bells'], 'G4:9 | -:9 | G4:9 | F#4:9', 50, bus='far').dr({'T': 'X.....x..', 'b': '....x..xx'}, 1, 72).wind(1.4, 380).boom(0, 18).rise(9, .8)
    T.sec(C).ost(i['dulcimer'], '0 1 2 1 3 2 1 2 1', 1, 70, 55, 'lead', pan=42).bass(i['contra'], '0:0:2 2:0:1 4:0:2 6:7:1 8:0:1', 84).pad(i['strings'], 46, 46, 68).mel(i['clarinet'], M, 90).dr(k, 1, 78).boom(0, 36)
    s = T.sec(C).ost(i['strings'], '0 0 1 0 2 0 1 2 1', 1, 76, 55, gate=.6).bass(i['contra'], '0:0:2 2:0:1 4:0:2 6:7:1 8:0:1', 90).bass(i['trombone'], '0:12:4 6:12:3', 70, bus='orch').mel(i['strings'], M, 88, harm=1).mel(i['clarinet'], M, 74, 12, pan=80).pad(i['choir'], 62, 53, 74, 'far')
    s.dr({**k, 'P': 'X...X.X..', 'c': 'X' + '.' * 35}, 1, 86).boom(0, 18, 36, 54)
    T.sec('Cm Cm Gm Gm Eb Eb D D').pad(i['trem'], 56, 48, 70, swell=30).ost(i['musicbox'], '4 . 3 . 2 . 1 . .', 1, 58, 67, 'lead', pan=86).bass(i['contra'], '0:0:9', 72).mel(i['violin'], 'G5:6 Eb5:3 | D5:4 C5:5 | Bb4:6 D5:3 | G5:9 | Bb5:6 G5:3 | F5:4 Eb5:5 | D5:6 C5:3 | F#5:9', 78).dr({'T': 'X.....x..', 'w': '..x...x.x'}, 1, 68).wind(1.4, 420).roll(9, 20, 110, 'P').rise(18, 1.3)
    s = T.sec(C2).ost(i['strings'], '0 0 1 0 2 0 1 2 1', 1, 84, 55, gate=.6).pad(i['choir'], 86, 53, 77, 'far', n=2).bass(i['contra'], '0:0:1 1:0:1 2:0:1 3:0:1 4:0:1 5:0:1 6:7:1 7:7:1 8:0:1', 92).bass(i['tuba'], '0:12:4 6:12:3', 74).mel(i['brass'], M2, 94).mel(i['trumpet'], M2, 84, pan=78).mel(i['clarinet'], M2, 84, 12, pan=46).ost(i['dulcimer'], '3 2 1 2 3 4 3 2 1', 1, 58, 67, 'lead', pan=40)
    s.dr({'T': 'X.xxX.xxx', 'M': '..x...x.x', 'P': 'X...X.X..', 'c': 'X' + '.' * 17, 'S': '....X...x', 'j': 'x.x.x.x.x', 'b': 'x..xx.x.x'}, 1, 90).boom(0, 18, 36, 54)
    T.sec('Gm Eb D Gm').ost(i['dulcimer'], '0 1 2 1 3 2 1 2 1', 1, 70, 55, 'lead', pan=42).bass(i['contra'], '0:0:2 2:0:1 4:0:2 6:7:1 8:0:1', 86).mel(i['clarinet'], 'D5:4 G4:5 | Bb4:4 G4:5 | A4:4 F#4:5 | G4:9', 80).dr(k, 1, 80)
    finale(T)
    export(T, OUT + 'boss_gulyabani.mp3', loud=-14)


def sahmeran():
    # 10/8 curcuna (2+3+2+3), hicaz: ney, saz ve yılanın kıvrımı
    T = Track('Yılanların Şahı', 228, 10)
    M = 'D5:2 Eb5:3 F#5:2 Eb5:3 | D5:5 A4:5 | Bb4:2 C5:3 D5:2 Eb5:3 | D5:2 C5:3 Bb4:2 A4:3 | F#5:2 G5:3 A5:2 G5:3 | F#5:5 Eb5:5 | G5:2 F#5:3 Eb5:2 C5:3 | D5:10'
    M2 = 'A5:5 Bb5:2 A5:3 | G5:2 F#5:3 Eb5:5 | F#5:2 G5:3 A5:2 C6:3 | Bb5:2 A5:3 G5:5 | D6:5 C6:2 Bb5:3 | A5:2 G5:3 F#5:5 | Eb5:2 F#5:3 G5:2 F#5:3 | D5:10'
    C, C2 = 'D Gm Eb D D Cm Cm D', 'D Eb D Gm Gm Eb Cm D'
    k = {'b': 'X..x.x.x.x', 'g': '..x..x..xx', 'j': 'x.x..x.x..', 'T': 'X....x....'}
    T.sec('D5 D5 Eb5 D5').pad(i['bowed'], 46, 38, 62, 'far').mel(i['shaku'], 'D5:7 Eb5:3 | F#5:3 Eb5:2 D5:5 | G5:5 F#5:2 Eb5:3 | D5:10', 78).ost(i['harp'], '0 . . 1 . . 2 . 1 .', 1, 54, 50, 'lead', pan=84).dr({'b': 'x......o..', 'j': '.....o....'}, 1, 60).wind(.8, 900)
    T.sec(C).ost(i['sitar'], '0 1 2 1 2 0 1 2 1 0', 1, 66, 50, 'lead', pan=42).bass(i['contra'], '0:0:2 2:0:2 5:0:2 7:7:3', 80).pad(i['slow'], 46, 46, 69).mel(i['shaku'], M, 88).dr(k, 1, 76).boom(0, 40)
    s = T.sec(C).ost(i['strings'], '0 0 1 0 1 2 0 2 1 0', 1, 74, 50, gate=.6).ost(i['sitar'], '3 2 1 2 1 3 2 1 2 1', 1, 56, 62, 'lead', pan=40).bass(i['contra'], '0:0:2 2:0:2 5:0:2 7:7:3', 88).mel(i['strings'], M, 88, pan=70).mel(i['violin'], M, 80, 12, pan=48).mel(i['oboe'], M, 70, harm=1).pad(i['ooh'], 60, 54, 74, 'far')
    s.dr({**k, 'P': 'X....x....', 'c': 'X' + '.' * 39, 's': 'x.xx.x.xx.'}, 1, 84).boom(0, 20, 40, 60)
    T.sec('Gm Gm D D Eb Eb D D').pad(i['choirpad'], 58, 50, 72, 'far', swell=20).ost(i['harp'], '0 1 2 3 4 5 4 3 2 1', 1, 54, 50, 'lead', pan=84).bass(i['cello'], '0:12:10', 62).mel(i['english'], 'Bb4:5 D5:5 | G5:7 F#5:3 | A5:5 G5:2 F#5:3 | D5:10 | G5:5 Bb5:5 | A5:4 G5:3 F#5:3 | Eb5:5 F#5:5 | A5:10', 80).dr({'b': 'x....x.x..', 'j': '..x....x..'}, 1, 62).roll(10, 18, 108, 'P').rise(20, 1.1)
    s = T.sec(C2).ost(i['strings'], '0 0 1 0 1 2 0 2 1 0', 1, 84, 50, gate=.6).pad(i['choir'], 86, 54, 78, 'far', n=2).bass(i['contra'], '0:0:1 1:0:1 2:0:1 3:0:1 4:0:1 5:0:1 6:0:1 7:7:1 8:7:1 9:0:1', 92).bass(i['trombone'], '0:12:5 5:12:5', 76, bus='orch').mel(i['brass'], M2, 92).mel(i['strings'], M2, 92, pan=52).mel(i['shanai'], M2, 58, pan=80).ost(i['sitar'], '3 2 1 2 1 3 2 1 2 1', 1, 58, 62, 'lead', pan=38)
    s.dr({'T': 'X.x..X.xx.', 'M': '..x.x..x.x', 'P': 'X....X.x..', 'c': 'X' + '.' * 19, 'S': '.....X...x', 'b': 'X..x.x.x.x', 'g': '..x..x..xx', 'j': 'x.x..x.x..'}, 1, 90).boom(0, 20, 40, 60)
    T.sec('D Eb Cm D').ost(i['sitar'], '0 1 2 1 2 0 1 2 1 0', 1, 66, 50, 'lead', pan=42).bass(i['contra'], '0:0:2 2:0:2 5:0:2 7:7:3', 84).mel(i['shaku'], 'D5:5 F#5:5 | G5:5 Eb5:5 | C5:5 Eb5:5 | D5:10', 78).dr(k, 1, 78)
    finale(T)
    export(T, OUT + 'boss_sahmeran.mp3', loud=-14, rev=2.8)


def tengiz():
    # 6/8 dalga: kornolar, koro ve timpani
    T = Track('Kırık Deniz', 252, 6)
    M = 'E4:2 B4:1 E5:3 | F#5:2 G5:1 F#5:3 | D5:2 E5:1 B4:3 | A4:2 B4:1 G4:3 | E4:2 B4:1 E5:3 | G5:2 A5:1 B5:3 | A5:2 F#5:1 D5:3 | E5:6 | C5:2 E5:1 G5:3 | F#5:2 E5:1 D5:3 | B4:2 D5:1 G5:3 | F#5:6 | E5:2 G5:1 B5:3 | C6:2 B5:1 A5:3 | G5:3 F#5:3 | D#5:6'
    C = 'Em Bm G C Em G D Em C D G D Em Am B B'
    w = '0 1 2 3 2 1'
    T.sec('Em Em C C Am Am B B').pad(i['slow'], 48, 40, 66, swell=18).ost(i['harp'], '0 1 2 3 4 3', 1, 54, 52, 'lead', pan=84).bass(i['contra'], '0:0:6', 66).mel(i['horn'], 'E3:3 B3:3 | E4:6 | G4:3 E4:3 | C4:6 | A3:3 C4:3 | E4:6 | D#4:3 F#4:3 | B4:6', 82).wind(2.2, 520).dr({'P': 'o.....'}, 1, 60).rise(12, 1)
    s = T.sec(C).ost(i['strings'], w, 1, 72, 47, gate=.75).bass(i['contra'], '0:0:3 3:7:3', 82).mel(i['horn'], M, 90).mel(i['cello'], M, 74, -12, 'orch').dr({'T': 'X..x.x', 'P': 'X.....', 's': 'x.ox.o'}, 1, 80).boom(0, 24, 48, 72)
    s = T.sec(C).ost(i['strings'], w, 1, 78, 47, gate=.75).pad(i['choir'], 80, 52, 76, 'far').bass(i['contra'], '0:0:2 2:0:1 3:7:2 5:0:1', 88).bass(i['tuba'], '0:12:6', 70).mel(i['brass'], M, 88).mel(i['strings'], M, 88, 12, pan=48).mel(i['horn'], M, 82, harm=1).dr({'T': 'X.xx.x', 'P': 'X..x..', 'c': 'X' + '.' * 47, 's': 'x.ox.o', 'S': '...x..'}, 1, 86).boom(0, 24, 48, 72)
    T.sec('Am Am Em Em C C B B').pad(i['ooh'], 60, 52, 74, 'far', swell=16).pad(i['trem'], 48, 47, 70, swell=30).ost(i['celesta'], '4 3 2 3 2 1', 1, 52, 69, 'lead', pan=86).bass(i['contra'], '0:0:6', 72).mel(i['flute'], 'C5:3 E5:3 | A5:6 | G5:3 F#5:3 | E5:6 | G5:3 E5:3 | C5:6 | D#5:3 F#5:3 | B5:6', 78).wind(2.2, 560).roll(6, 20, 112, 'P').rise(12, 1.4)
    s = T.sec(C).ost(i['strings'], '0 1 2 3 2 1', 1, 86, 47, gate=.7).pad(i['choir'], 92, 52, 79, 'far', n=2).pad(i['organ'], 48, 45, 71, 'orch').bass(i['contra'], '0:0:1 1:0:1 2:0:1 3:7:1 4:7:1 5:0:1', 94).bass(i['trombone'], '0:12:6', 78, bus='orch').mel(i['brass'], M, 96).mel(i['trumpet'], M, 88, pan=78).mel(i['strings'], M, 92, 12, pan=48).mel(i['horn'], M, 86, harm=1)
    s.dr({'T': 'X.xX.x', 'M': '..x..x', 'P': 'X..X.x', 'c': 'X' + '.' * 23, 'S': '...X..', 's': 'xoxxox', 'B': 'X..X..'}, 1, 92).boom(0, 12, 24, 36, 48, 60, 72, 84)
    T.sec('Em C Am B').ost(i['strings'], w, 1, 74, 47, gate=.75).bass(i['contra'], '0:0:3 3:7:3', 84).mel(i['horn'], 'E4:3 B4:3 | G4:3 E4:3 | A4:3 C5:3 | B4:6', 86).dr({'T': 'X..x.x', 'P': 'X.....'}, 1, 82).wind(2.2, 520)
    finale(T)
    export(T, OUT + 'boss_tengiz.mp3', loud=-14, rev=3.2)


ALL = dict(menu=menu, day=day, night=night, ink=ink, isles=isles, yggrath=yggrath, sarhazar=sarhazar, vhalgrim=vhalgrim, morvenna=morvenna, ignarok=ignarok, nyxaal=nyxaal, oktaron=oktaron, umbrax=umbrax, gulyabani=gulyabani, sahmeran=sahmeran, tengiz=tengiz)
OUT = (sys.argv[1] if len(sys.argv) > 1 else '../../game/public/audio').rstrip('/') + '/'


def run(k):
    ALL[k]()


if __name__ == '__main__':
    names = sys.argv[2:] or list(ALL)
    with ProcessPoolExecutor(3) as ex:
        list(ex.map(run, names))
