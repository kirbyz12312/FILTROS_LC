<Qucs Schematic 0.0.19>
<Properties>
  <View=-80,-120,760,654,1,0,0>
  <Grid=10,10,1>
  <DataSet=ej1_bode_AC.dat>
  <DataDisplay=ej1_bode_AC.dpl>
  <OpenDisplay=1>
  <Script=ej1_bode_AC.m>
  <RunScript=0>
  <showFrame=0>
  <FrameText0=Ejercicio III.1 - Filtro Paso Bajo Butterworth (AC Bode)>
  <FrameText1=Drawn By:>
  <FrameText2=Date:>
  <FrameText3=Revision:>
</Properties>
<Symbol>
</Symbol>
<Components>
  <Eqn Eqn1 1 290 330 -30 16 0 0 "Gan_dB=dB(Vout.v/Vg.v)" 1 "Aten_rel_dB=-dB(Vout.v/(0.8*Vg.v))" 1 "yes" 0>
  <Vac V1 1 -10 180 18 -26 0 1 "1 V" 1 "1 kHz" 0 "0" 0 "0" 0>
  <GND * 1 -10 260 0 0 0 0>
  <R RL 1 630 200 17 -26 0 1 "4 kOhm" 1 "26.85" 0 "0.0" 0 "0.0" 0 "26.85" 0 "US" 0>
  <GND * 1 630 260 0 0 0 0>
  <C C2 1 440 220 17 -26 0 1 "27.730 nF" 1 "" 0 "neutral" 0>
  <GND * 1 440 270 0 0 0 0>
  <R Rg 1 150 150 -26 15 0 0 "1 kOhm" 1 "26.85" 0 "0.0" 0 "0.0" 0 "26.85" 0 "US" 0>
  <L L1 1 250 150 -26 10 0 0 "873.261 mH" 1 "" 0>
  <.AC AC1 1 -50 300 0 47 0 0 "log" 1 "100 Hz" 1 "10 kHz" 1 "401" 1 "no" 0>
</Components>
<Wires>
  <-10 210 -10 260 "" 0 0 0 "">
  <390 150 630 150 "Vout" 430 120 0 "">
  <630 150 630 170 "" 0 0 0 "">
  <630 230 630 260 "" 0 0 0 "">
  <390 190 440 190 "" 0 0 0 "">
  <390 150 390 190 "" 0 0 0 "">
  <440 250 440 270 "" 0 0 0 "">
  <-10 150 120 150 "Vg" 100 120 90 "">
  <280 150 390 150 "" 0 0 0 "">
  <180 150 220 150 "" 0 0 0 "">
</Wires>
<Diagrams>
</Diagrams>
<Paintings>
</Paintings>
