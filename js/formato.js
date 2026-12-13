/* Números con punto decimal y espacio fino para miles, igual que el informe. */
window.Formato = {
  num(v, dec = 0) {
    const [ent, frac] = Math.abs(v).toFixed(dec).split('.');
    const miles = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const signo = v < 0 && Number(v.toFixed(dec)) !== 0 ? '−' : '';
    return signo + miles + (frac ? '.' + frac : '');
  },
  corto(v, cifras = 4) { return this.num(v, Math.max(0, cifras - 1 - Math.floor(Math.log10(Math.abs(v) || 1)))).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); },
};
