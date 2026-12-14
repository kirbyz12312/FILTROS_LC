<Qucs Schematic 0.0.19>
<Properties>
  <View=-80,-120,760,654,1,0,0>
  <Grid=10,10,1>
  <DataSet=ej1_osciloscopio_3kHz.dat>
  <DataDisplay=ej1_osciloscopio_3kHz.dpl>
  <OpenDisplay=1>
  <Script=ej1_osciloscopio_3kHz.m>
  <RunScript=0>
  <showFrame=0>
  <FrameText0=Ejercicio III.1 - Osciloscopio a 3 kHz>
  <FrameText1=Drawn By:>
  <FrameText2=Date:>
  <FrameText3=Revision:>
</Properties>
<Symbol>
</Symbol>
<Components>
  <C C2 1 390 210 17 -26 0 1 "27.730 nF" 1 "" 0 "neutral" 0>
  <GND * 1 390 240 0 0 0 0>
  <.TR TR1 1 60 290 0 79 0 0 "lin" 1 "0" 1 "3 ms" 1 "901" 1 "Trapezoidal" 0 "2" 0 "1 ns" 0 "1e-16" 0 "150" 0 "0.001" 0 "1 pA" 0 "1 uV" 0 "26.85" 0 "1e-3" 0 "1e-6" 0 "1" 0 "CroutLU" 0 "no" 0 "yes" 0 "0" 0>
  <R RL 1 610 200 17 -26 0 1 "4 kOhm" 1 "26.85" 0 "0.0" 0 "0.0" 0 "26.85" 0 "US" 0>
  <GND * 1 610 300 0 0 0 0>
  <Vac V1 1 -20 180 18 -26 0 1 "10 V" 1 "3 kHz" 1 "0" 0 "0" 0>
  <GND * 1 -20 290 0 0 0 0>
  <R Rg 1 120 140 -26 15 0 0 "1 kOhm" 1 "26.85" 0 "0.0" 0 "0.0" 0 "26.85" 0 "US" 0>
  <L L1 1 240 140 -26 10 0 0 "873.261 mH" 1 "" 0>
</Components>
<Wires>
  <390 150 390 180 "" 0 0 0 "">
  <390 150 610 150 "Vout" 360 50 0 "">
  <610 150 610 170 "" 0 0 0 "">
  <610 230 610 300 "" 0 0 0 "">
  <-20 210 -20 290 "" 0 0 0 "">
  <90 140 90 150 "" 0 0 0 "">
  <-20 150 90 150 "Vg" 80 50 100 "">
  <270 140 270 150 "" 0 0 0 "">
  <270 150 390 150 "" 0 0 0 "">
  <150 140 210 140 "" 0 0 0 "">
</Wires>
<Diagrams>
</Diagrams>
<Paintings>
</Paintings>
