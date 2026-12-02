# -*- coding: utf-8 -*-
import subprocess, sys
r = subprocess.run(['netsh','advfirewall','firewall','add','rule','name=OTA-Altair-18706','dir=in','action=allow','protocol=TCP','localport=18706'], capture_output=True, text=True)
print('rc:', r.returncode)
print((r.stdout or '')[:200])
print((r.stderr or '')[:200])
