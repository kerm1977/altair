# -*- coding: utf-8 -*-
import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
p = r'C:\Users\MINIOS\Documents\appfactory\proyectos\otras\altair\www\css\index.css'
s = open(p, encoding='utf-8', errors='replace').read()
if 'haloGirando' in s:
    print('halo ya existe')
    sys.exit()

halo = '''
/* halo de luz girando alrededor de la bolita activa — colores suaves difuminados */
.bead-wrapper.active::before {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 190%;
    height: 190%;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: conic-gradient(
        rgba(120, 180, 255, 0.0),
        rgba(120, 180, 255, 0.85) 70deg,
        rgba(255, 210, 230, 0.0) 110deg,
        rgba(255, 150, 170, 0.8) 170deg,
        rgba(255, 240, 190, 0.0) 220deg,
        rgba(255, 215, 130, 0.8) 280deg,
        rgba(190, 220, 255, 0.0) 330deg,
        rgba(120, 180, 255, 0.0) 360deg
    );
    filter: blur(6px);
    animation: haloGirando 3.2s linear infinite;
    z-index: -1;
    pointer-events: none;
}

@keyframes haloGirando {
    from { transform: translate(-50%, -50%) rotate(0deg); }
    to   { transform: translate(-50%, -50%) rotate(360deg); }
}

'''
# insertar despues de la regla .bead-wrapper.active { z-index: 25; }
ancla = '.bead-wrapper.active {\n    z-index: 25;\n}'
if ancla in s:
    s = s.replace(ancla, ancla + '\n' + halo, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('halo giratorio agregado')
else:
    print('ancla no hallada')
