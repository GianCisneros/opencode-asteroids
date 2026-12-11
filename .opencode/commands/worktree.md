---
description: Crea un worktree de git a partir del argumento
---

Analiza este argumento: $ARGUMENTS

Si el argumento está vacío, detente aquí: no ejecutes ningún comando y pide el nombre del worktree.

Deriva un nombre de worktree en kebab-case: minúsculas, palabras separadas por guiones, sin espacios ni caracteres especiales (solo letras, números y guiones).

Ejecuta exactamente un único comando con la herramienta de shell:

git worktree add .worktrees/<nombre-derivado>

No hagas nada más: no cambies de directorio, no crees archivos, no hagas commits, no ejecutes ningún otro comando. Si el comando falla (por ejemplo, que el worktree ya exista), reporta el error de git tal cual y detente.

Si los argumentos es muy largo simplificalo a un nombre significativo.