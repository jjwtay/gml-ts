---
"@gml-ts/parser": patch
---

The index in the path of an error or a report counts the elements with the same name, also inside of geometries where elements of several names can be mixed. The first `gml:pointProperty` after two `gml:pos` is now `/LineString/pointProperty[0]`, and was `/LineString/pointProperty[2]`. What is read and written, the options and the types stay the same.
