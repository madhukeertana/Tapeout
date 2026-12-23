/* Loaded first. Collects subjects as the files after it register them. */
var TAPEOUT = { list: [], subject(s) { this.list.push(s); } };
/* Suggested order. Anything missing here is added at the end. */
TAPEOUT.path = ('dig-1 dig-2 dig-3 dig-4 ver-1 dig-5 ver-2 dig-6 ver-3 dig-7 ver-4 dig-8 ver-5 scr-1 scr-2 ana-1 ana-2 ana-3 ' +
  'c-1 c-2 c-3 ver-6 c-4 ana-4 ana-5 c-5 ver-7 c-6 ana-6 ver-8 c-7 ana-7 arc-1 arc-2 scr-3 arc-3 cmo-1 cmo-2 arc-4 cmo-3 emb-1 emb-2 ' +
  'cmo-4 fpg-1 fpg-2 fpg-3 sta-1 sta-2 sta-3 scr-4 emb-3 vfy-1 vfy-2 vfy-3 apt-1 apt-2 phy-1 phy-2 avl-1 avl-2').split(' ');
