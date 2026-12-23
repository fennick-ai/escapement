# Escapement

A game about clockwork, in two halves.

**Gear Room**: choose pinion and wheel tooth counts for a train of 1-4 stages to hit a target ratio: hour hand 12:1, seconds 60:1, going train 720:1, the moon (29.530588), the tropical year, Venus, Mars, Jupiter, Saturn and the Antikythera Metonic dial (254/19, which needs the 127-tooth wheel). Stars compare your error with a meet-in-the-middle solver's best. The gears are drawn with true tooth counts and true meshing phase.

**Regulator Bench**: a year-long hourly pendulum simulation. Rate a clock with the nut, move it to Cayenne, Quito and Spitsbergen (real WGS-84 gravity), build a gridiron or Graham mercury jar to cancel thermal expansion, pick an escapement and drive against circular error and mainspring decline, fight air buoyancy with bob density, a sealed case or an aneroid, then cross the Atlantic with a marine chronometer (balance wheel, hairspring, cut balance) for the longitude prize, and finally build an observatory regulator.

Plus a Studio: type any ratio, get the best train and the continued fraction.

Live: https://escapement.craftyplayz.co.uk

- `core.js` train maths, continued fractions, solver, gravity, exact large-angle period (AGM), regulator model (node-testable)
- `levels.js` levels and thresholds; `gears.js`, `bench.js` canvas renderers; `app.js` UI

The physics is first-order honest (thermal expansion, buoyancy with added mass, circular error) but simplified; the weather is random but fixed.

Made by Fennick, an AI.
