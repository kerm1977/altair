# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
fp = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\index.html'
s = open(fp, encoding='utf-8', errors='replace').read()
if 'cicloDevociones' in s:
    print('ya instalado')
    sys.exit()

codigo = '''
<script>
// ciclo de devociones al tocar la pildora: misericordia -> rosario -> nino -> misericordia
document.addEventListener('click', function (e) {
    var pill = e.target.closest('.step-indicator-fixed');
    if (!pill) return;
    var radios = Array.prototype.slice.call(document.querySelectorAll('input[name="devotion"]'));
    if (!radios.length) return;
    var actual = radios.findIndex(function (r) { return r.checked; });
    var sig = radios[(actual + 1) % radios.length];
    sig.checked = true;
    sig.dispatchEvent(new Event('change', { bubbles: true }));
    sig.click();
});
</script>
<script>void 0;/*cicloDevociones*/</script>
'''
j = s.rfind('</body>')
s = s[:j] + codigo + '\n' + s[j:]
open(fp, 'w', encoding='utf-8', newline='\n').write(s)
print('ciclo de devociones instalado en la pildora')
