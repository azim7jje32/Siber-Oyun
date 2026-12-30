// Avatarlar 16x16 pikseldir. Yarım çizilir, aynalanır; `extra` asimetrik parçaları ekler: [x, y, 'renkler'] (soldan sağa).
// Yeni avatar eklemek için listeye bir nesne ekle.
const list = [
  { id: 'buyucu', name: 'Siber Büyücü', half: [
    '........', '.....PPP', '....Pppp', '...Ppppp', '...Pppkk', '..Ppkkkk', '..Ppkkgk', '..Ppkkkk', '...Ppppp', '...PPppp', '..Ppppyy', '.PppPppp', '.PppPppp', '.ttPPppp', '...Ppppp', '...PPPPP'],
    extra: [[13, 4, 'ggg'], [13, 5, 'gwg'], [13, 6, 'ggg'], [14, 7, 'b'], [14, 8, 'b'], [14, 9, 'b'], [14, 10, 'b'], [14, 11, 'b'], [14, 12, 'b'], [13, 13, 'tb'], [14, 14, 'b'], [14, 15, 'b']] },
  { id: 'ajan', name: 'Neon Ajan', half: [
    '....BBBB', '...BBBBB', '...BBBBB', '...BBttt', '...Btttt', '..cccccc', '..cwcccc', '...ccccc', '...ttttt', '....tttt', '...ddddw', '..dddddw', '.dddDddr', '.dddDddr', '.ttdDddd', '...ddd..'],
    extra: [[2, 5, 'nnnnnnnnnnnn'], [7, 7, 'tt']] },
  { id: 'ninja', name: 'Siber Ninja', half: [
    '........', '....dddd', '...ddddd', '...ddddd', '...rrrrr', '...dtttt', '...dtkwt', '...ddddd', '....dddd', '...ddddd', '..dddddd', '.ddDdddd', '.ddDrrrr', '.ttDdddd', '...ddddd', '...DDD..'],
    extra: [[13, 4, 'rr'], [14, 5, 'rr'], [15, 6, 'r'], [2, 0, 'y'], [1, 1, 'y'], [2, 1, 'b'], [3, 1, 'y'], [2, 2, 'b']] },
  { id: 'sovalye', name: 'Beyaz Şapkalı Şövalye', half: [
    '.....www', '....wwww', '....wwww', '....yyyy', '.wwwwwww', '.eeeeeee', '...sssss', '...skkck', '...skkkk', '....ssss', '..sswwww', '.sswwwww', '.ssSwwww', '.ssSwwyy', '...Sssss', '...sss..'],
    extra: [[0, 10, 'gggggg'], [0, 11, 'ggyygg'], [0, 12, 'gyyyyg'], [0, 13, 'ggyygg'], [1, 14, 'gGGg'], [2, 15, 'GG']] },
  { id: 'kedi', name: 'Hacker Kedi', half: [
    '........', '..oo....', '..ono...', '..onoooo', '..oooooo', '.coooooo', '.cogkooo', '.cogkooo', '..oowwww', '..oowwww', '...ooooo', '..dddddd', '..dddddd', '.odddddg', '..dddddd', '...oo...'],
    extra: [[7, 8, 'nn'], [7, 4, 'OO'], [7, 3, 'OO'], [14, 9, 'o'], [14, 10, 'oo'], [15, 11, 'o'], [15, 12, 'o'], [14, 13, 'oo'], [13, 14, 'oo']] },
  { id: 'avci', name: 'Veri Avcısı', half: [
    '........', '....nnnn', '...nnnnn', '..nnnnnn', '..nnnttt', '..nntttt', '..nttktt', '..nttktt', '..nntttt', '..nn.ttt', '..nyyyyy', '.yyyyyww', '.yyYyygg', '.ttYyyyy', '...SSSSS', '...SS...'],
    extra: [[9, 6, 'gggg'], [9, 7, 'gwgg'], [13, 5, 'g'], [13, 4, 'g'], [13, 3, 'r'], [1, 8, 'n'], [1, 9, 'nn'], [1, 10, 'n']] },
  { id: 'robot', name: 'Paslı Robot', half: [
    '.......r', '.......s', '...sssss', '..seeeee', '..sekkkk', '..sekgkk', '..sekgkk', '..sekkkk', '..seeeee', '...sssss', '......SS', '..sseeee', '.sseSeyy', '.s.eSeee', '.g.sssss', '...ss...'],
    extra: [[6, 7, 'gggg'], [3, 3, 'o'], [11, 8, 'oo'], [4, 13, 'o']] },
  { id: 'ejder', name: 'Bayt Ejderi', half: [
    '...y....', '...yy...', '....Gggg', '...ggggg', '..gggggg', '..gwkggg', '..gwkggg', '..gggggg', '..ggggGg', '...gwggw', '....gggg', '...ggyyy', '..gggyyy', '..Gggyyy', '...ggyyy', '..gggg..'],
    extra: [[0, 10, 'rr'], [0, 11, 'rrr'], [1, 12, 'rr'], [14, 10, 'rr'], [13, 11, 'rrr'], [13, 12, 'rr'], [7, 1, 'GG']] },
]

export const avatars = list.map(({ id, name, half, extra }) => {
  const grid = half.map((h) => [...h, ...[...h].reverse()])
  for (const [x, y, chars] of extra) [...chars].forEach((c, i) => { if (grid[y] && x + i < 16) grid[y][x + i] = c })
  return { id, name, sprite: `av-${id}`, rows: grid.map((r) => r.join('')) }
})
export const avatarOf = (id) => avatars.find((a) => a.id === id) ?? avatars[0]
