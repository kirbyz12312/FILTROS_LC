<Qucs Schematic 0.0.19>
<Properties>
  <View=-80,0,760,520,1,0,0>
  <Grid=10,10,1>
  <DataSet=ej1_senal_mixta_filtrada.dat>
  <DataDisplay=ej1_senal_mixta_filtrada.dpl>
  <OpenDisplay=1>
  <Script=ej1_senal_mixta_filtrada.m>
  <RunScript=0>
  <showFrame=0>
  <FrameText0=Ejercicio III.1 - Señal Mixta (500 Hz + 5 kHz) Filtrada>
  <FrameText1=Drawn By:>
  <FrameText2=Date:>
  <FrameText3=Revision:>
</Properties>
<Symbol>
</Symbol>
<Components>
  <Vac V_baja 1 80 180 18 -26 0 1 "5 V" 1 "500 Hz" 1 "0" 0 "0" 0>
  <Vac V_alta 1 80 240 18 -26 0 1 "5 V" 1 "5 kHz" 1 "0" 0 "0" 0>
  <GND * 1 80 270 0 0 0 0>
  <R Rg 1 180 150 -26 15 0 0 "1 kOhm" 1 "26.85" 0 "0.0" 0 "0.0" 0 "26.85" 0 "US" 0>
  <L L1 1 300 150 -26 10 0 0 "873.261 mH" 1 "" 0>
  <C C2 1 390 210 17 -26 0 1 "27.730 nF" 1 "" 0 "neutral" 0>
  <GND * 1 390 240 0 0 0 0>
  <R RL 1 490 210 17 -26 0 1 "4 kOhm" 1 "26.85" 0 "0.0" 0 "0.0" 0 "26.85" 0 "US" 0>
  <GND * 1 490 240 0 0 0 0>
  <.TR TR1 1 180 310 0 51 0 0 "lin" 1 "0" 1 "6 ms" 1 "601" 1 "Trapezoidal" 0 "2" 0 "1 us" 0 "1e-16" 0 "150" 0 "0.001" 0 "1 pA" 0 "1 uV" 0 "26.85" 0 "1e-3" 0 "1e-6" 0 "1" 0 "CroutLU" 0 "no" 0 "yes" 0 "0" 0>
</Components>
<Wires>
  <80 150 150 150 "Vg" 100 120 0 "">
  <210 150 270 150 "" 0 0 0 "">
  <330 150 390 150 "" 0 0 0 "">
  <390 150 390 180 "" 0 0 0 "">
  <390 150 490 150 "Vout" 430 120 0 "">
  <490 150 490 180 "" 0 0 0 "">
</Wires>
<Diagrams>
</Diagrams>
<Paintings>
</Paintings>
