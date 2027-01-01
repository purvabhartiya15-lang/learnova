import { ConceptNode, EngineeringTrack, FacultyInterventionRow } from '../types';

export const CONCEPT_NODES: ConceptNode[] = [
  {
    id: 'complex-algebra',
    code: 'MATH-101',
    title: 'Complex Algebra & Euler Form',
    subject: 'Engineering Mathematics',
    trackId: 'circuits',
    tier: 'Foundation',
    x: 100,
    y: 120,
    prerequisites: [],
    defaultMastery: 88,
    defaultStatus: 'mastered',
    estimatedMinutes: 18,
    whyRecommended:
      'Foundation for phasor rotation and frequency-domain circuit analysis. Strong mastery here prevents sign and phase-angle errors downstream.',
    summary:
      'Complex numbers let engineers encode both magnitude and phase angle in a single algebraic object. Converting cleanly between rectangular (a + jb) and polar (r∠θ) forms turns sinusoidal calculus into straightforward algebra.',
    keyEquation: 'r * e^(j*theta) = r * (cos(theta) + j * sin(theta))',
    equationSpoken:
      'r times e to the j theta equals r times the sum of cosine theta and j sine theta.',
    derivationSteps: [
      'Represent real part along the horizontal axis and imaginary (j = sqrt(-1)) part vertically.',
      'Compute magnitude r = sqrt(a^2 + b^2) and quadrant-aware phase theta = atan2(b, a).',
      'Use rectangular form for addition/subtraction; use polar form for multiplication/division.',
      'Apply Euler identity to link rotating vectors with steady-state cosine waveforms.',
    ],
    industryCase:
      'RF front-end engineers convert S-parameter complex measurements between rectangular and polar Smith-chart coordinates to design impedance-matching networks for 5G antennas.',
    audioScript:
      'Complex algebra pairs magnitude and phase into one term. Use rectangular form when adding or subtracting voltages. Switch to polar form when multiplying impedances or dividing voltage by current. Always check which quadrant your real and imaginary parts occupy before calculating the angle.',
    commonMisconception: {
      id: 'atan-quadrant',
      title: 'Ignoring quadrant sign in arctangent phase',
      description:
        'Using raw atan(b/a) gives the same angle for (-3 - j4) and (3 + j4), shifting phase by 180 degrees.',
      remediation:
        'Sketch the vector on the complex plane before computing theta. Whenever the real part is negative, add or subtract 180 degrees from atan(b/a).',
    },
  },
  {
    id: 'phasors',
    code: 'EE-104',
    title: 'Phasors & Complex Impedance',
    subject: 'Circuit Theory',
    trackId: 'circuits',
    tier: 'Core Theory',
    x: 310,
    y: 120,
    prerequisites: ['complex-algebra'],
    defaultMastery: 54,
    defaultStatus: 'gap',
    estimatedMinutes: 25,
    whyRecommended:
      'Flagged as a root prerequisite gap: 2 recent AC impedance errors trace back to adding reactances directly instead of combining j*w*L and 1/(j*w*C) vectorially.',
    summary:
      'In sinusoidal steady state at angular frequency omega (w), inductors present +j*w*L impedance and capacitors present -j/(w*C). Because these reactances act 90 degrees out of phase with resistance, total impedance requires complex vector addition.',
    keyEquation: 'Z_RLC = R + j * (w*L - 1/(w*C))',
    equationSpoken:
      'Total RLC impedance equals resistance R plus j times the quantity omega L minus one over omega C.',
    derivationSteps: [
      'Assume steady-state sinusoidal excitation v(t) = V_m cos(w*t + phi).',
      'Replace time differentiation d/dt with algebraic multiplication by j*w.',
      'Derive Z_L = j*w*L (+90 deg voltage lead) and Z_C = 1/(j*w*C) = -j/(w*C) (-90 deg voltage lag).',
      'Combine series components vectorially and inspect the sign of (w*L - 1/(w*C)) to tell inductive from capacitive behavior.',
    ],
    industryCase:
      'Power utility engineers cancel lagging inductive motor reactance (+j*w*L) with shunt capacitor banks (-j/(w*C)) to keep industrial power factor above 0.95 and reduce feeder losses.',
    audioScript:
      'In AC circuits, resistors, inductors, and capacitors do not add like plain numbers. Inductive reactance points upward on the imaginary axis, while capacitive reactance points downward. When they cancel completely, the circuit hits resonance and behaves purely resistively.',
    commonMisconception: {
      id: 'scalar-reactance-sum',
      title: 'Adding R, XL, and XC as scalar magnitudes',
      description:
        'Treating Z = R + XL + XC ignores the 90-degree phase shift between resistive and reactive voltages.',
      remediation:
        'Always write Z_L = +j*w*L and Z_C = -j/(w*C) first, group real and imaginary parts separately, and take sqrt(R^2 + (XL - XC)^2) for magnitude.',
    },
  },
  {
    id: 'rlc-resonance',
    code: 'EE-202',
    title: 'RLC Resonance & Bode Response',
    subject: 'Circuit Theory',
    trackId: 'circuits',
    tier: 'Analysis',
    x: 525,
    y: 120,
    prerequisites: ['phasors'],
    defaultMastery: 62,
    defaultStatus: 'review',
    estimatedMinutes: 30,
    whyRecommended:
      'Depends directly on Phasors & Complex Impedance. Once reactive cancellation is clear, tuning resonant frequency and quality factor Q becomes intuitive.',
    summary:
      'Series RLC resonance occurs when inductive and capacitive reactances cancel exactly at w_0 = 1/sqrt(L*C). At resonance, impedance drops to pure R, current peaks, and selectivity is governed by the quality factor Q.',
    keyEquation: 'w_0 = 1 / sqrt(L*C),   Q = (w_0 * L) / R',
    equationSpoken:
      'Resonant angular frequency omega zero equals one over the square root of L times C. Quality factor Q equals omega zero times L divided by R.',
    derivationSteps: [
      'Set the imaginary component of impedance to zero: w_0*L - 1/(w_0*C) = 0.',
      'Solve for resonant frequency w_0 = 1/sqrt(L*C), or f_0 = 1/(2*pi*sqrt(L*C)).',
      'At resonance, Z = R and voltage phase equals current phase (0 degrees).',
      'Compute bandwidth BW = w_0 / Q; higher resistance widens bandwidth and lowers peak selectivity.',
    ],
    industryCase:
      'Wireless EV charging pads tune primary and secondary RLC coils to 85 kHz resonance so high power transfers efficiently across an air gap with minimal reactive stress on inverter switches.',
    audioScript:
      'At resonance, the energy stored by the inductor balances the energy released by the capacitor every half-cycle. The source only supplies energy lost in the resistor. Use the interactive formula lab to sweep resistance, inductance, and capacitance and watch the impedance valley shift.',
    commonMisconception: {
      id: 'res-voltage-limit',
      title: 'Assuming inductor voltage cannot exceed source voltage',
      description:
        'At series resonance with high Q, reactive voltages across L and C cancel each other externally while individually reaching Q times the source voltage.',
      remediation:
        'Evaluate V_L = j*w_0*L*I and V_C = -j/(w_0*C)*I separately. They are equal in magnitude and 180 degrees out of phase, allowing safe cancellation in KVL while stressing component ratings.',
    },
    labType: 'rlc',
  },
  {
    id: 'equilibrium',
    code: 'ME-102',
    title: 'Free-Body Diagrams & Equilibrium',
    subject: 'Engineering Mechanics',
    trackId: 'statics',
    tier: 'Foundation',
    x: 100,
    y: 260,
    prerequisites: [],
    defaultMastery: 78,
    defaultStatus: 'mastered',
    estimatedMinutes: 20,
    whyRecommended:
      'Every structural mechanics problem starts by isolating the body and accounting for support reactions accurately before writing sum-of-forces equations.',
    summary:
      'Static equilibrium requires both zero net force and zero net moment about any chosen point. Isolating the body cleanly in a free-body diagram exposes hidden pin and roller reaction forces before algebraic solving.',
    keyEquation: 'Sum(F_x) = 0,   Sum(F_y) = 0,   Sum(M_O) = 0',
    equationSpoken:
      'Sum of forces in x equals zero, sum of forces in y equals zero, and sum of moments about point O equals zero.',
    derivationSteps: [
      'Draw the isolated structure completely detached from supports and ground.',
      'Replace pin supports with (R_x, R_y), rollers with one normal reaction, and fixed supports with (R_x, R_y, M).',
      'Pick a moment point where two unknown forces intersect to solve the third unknown immediately.',
      'Verify remaining forces with Sum(F_x)=0 and Sum(F_y)=0 as an independent check.',
    ],
    industryCase:
      'Bridge deck bearings pair a pin support at one abutment with a sliding roller at the opposite end so thermal expansion never induces destructive internal axial thrust.',
    audioScript:
      'Before solving any beam equation, isolate the member completely. Choose your moment center at the pin support so both pin reactions drop out of the moment equation, letting you solve the roller reaction directly.',
    commonMisconception: {
      id: 'missing-pin-component',
      title: 'Omitting horizontal reaction at pin supports',
      description:
        'Students often draw only vertical forces on pins, causing errors when diagonal loads or cables pull horizontally.',
      remediation:
        'Always replace a 2D pin with both R_x and R_y initially; only drop R_x after Sum(F_x)=0 proves it equals zero.',
    },
  },
  {
    id: 'shear-moment',
    code: 'ME-204',
    title: 'Shear Force & Bending Moment',
    subject: 'Mechanics of Materials',
    trackId: 'statics',
    tier: 'Core Theory',
    x: 310,
    y: 260,
    prerequisites: ['equilibrium'],
    defaultMastery: 59,
    defaultStatus: 'gap',
    estimatedMinutes: 28,
    whyRecommended:
      'Cross-subject prerequisite gap linked to equilibrium cut signs. Mastering where shear crosses zero locates maximum bending moment for beam sizing.',
    summary:
      'Internal shear V(x) and bending moment M(x) tell engineers where a beam is most likely to yield. By cutting the beam at section x and enforcing equilibrium, you map stress demands along the entire span.',
    keyEquation: 'dV/dx = -w(x),   dM/dx = V(x)',
    equationSpoken:
      'The derivative of shear V with respect to x equals negative distributed load w. The derivative of bending moment M with respect to x equals shear V.',
    derivationSteps: [
      'Solve external support reactions first using global equilibrium.',
      'Make a virtual cut between every load discontinuity and draw the left segment FBD.',
      'Apply positive internal sign convention: shear downward on the right face, moment counterclockwise on the right face.',
      'Locate maximum |M| where shear V(x) crosses zero or jumps at a concentrated moment.',
    ],
    industryCase:
      'Aerospace wing-spar engineers taper flange thickness toward the wingtip because root bending moment grows quadratically with aerodynamic span load.',
    audioScript:
      'The bending moment diagram is the running integral of the shear force diagram. Whenever shear passes through zero, bending moment reaches a local peak—that is the exact cross-section where beam stress checks matter most.',
    commonMisconception: {
      id: 'moment-sign-flip',
      title: 'Confusing negative bending moment with zero stress',
      description:
        'Assuming only positive sagging moments cause yielding ignores hogging regions over continuous supports where top fibers experience tension.',
      remediation:
        'Evaluate maximum stress from |M|_max regardless of sign; sign tells you which face (top or bottom) is in tension vs. compression.',
    },
    labType: 'beam',
  },
  {
    id: 'laplace',
    code: 'MATH-208',
    title: 'Laplace Transforms & s-Domain',
    subject: 'Signals & Systems',
    trackId: 'control',
    tier: 'Core Theory',
    x: 310,
    y: 390,
    prerequisites: ['complex-algebra'],
    defaultMastery: 68,
    defaultStatus: 'review',
    estimatedMinutes: 26,
    whyRecommended:
      'Connects directly to Complex Algebra via s = sigma + j*w. Bridges circuit differential equations and modern feedback control design.',
    summary:
      'The Laplace transform converts linear constant-coefficient differential equations into algebraic polynomials in complex frequency s = sigma + j*w, exposing both transient decay (sigma) and oscillation (w).',
    keyEquation: 'L{f\'(t)} = s * F(s) - f(0^-)',
    equationSpoken:
      'The Laplace transform of the derivative of f of t equals s times F of s minus the initial condition f at zero minus.',
    derivationSteps: [
      'Define the unilateral Laplace integral from t = 0^- to infinity using e^(-s*t).',
      'Replace derivatives with powers of s while retaining initial conditions.',
      'Form the transfer function G(s) = Output(s) / Input(s) with zero initial conditions.',
      'Check pole locations in the complex s-plane: left half-plane poles decay stably.',
    ],
    industryCase:
      'Flight-control engineers map aircraft pitch dynamics into s-plane poles so autopilot damping ratios prevent pilot-induced oscillations during turbulence.',
    audioScript:
      'Notice how Laplace generalizes phasors. Phasors use only the imaginary axis j omega for steady state. Laplace adds a real part sigma to capture startup transients and stability decay.',
    commonMisconception: {
      id: 'drop-initial-cond',
      title: 'Dropping initial conditions when transforming circuits',
      description:
        'Using G(s) = Y(s)/U(s) blindly for non-zero initial capacitor voltage or inductor current drops the transient response offset.',
      remediation:
        'Keep the -f(0^-) term whenever a problem states pre-charged energy storage elements before t = 0.',
    },
  },
  {
    id: 'control-response',
    code: 'EE-312',
    title: 'Transient Step Response & Stability',
    subject: 'Control Systems',
    trackId: 'control',
    tier: 'Application',
    x: 525,
    y: 335,
    prerequisites: ['laplace', 'rlc-resonance'],
    defaultMastery: 42,
    defaultStatus: 'next',
    estimatedMinutes: 32,
    whyRecommended:
      'Locked behind Phasors/RLC and Laplace foundations. Addressing those two prerequisites first cuts typical control-systems error rates significantly.',
    summary:
      'A first-order system responds exponentially with time constant tau, while second-order feedback loops trade rise time against overshoot via damping ratio zeta. Understanding poles explains both physical speed and stability margin.',
    keyEquation: 'y(t) = K * (1 - e^(-t / tau))   [first-order step]',
    equationSpoken:
      'Step response y of t equals DC gain K times one minus e to the negative t over time constant tau.',
    derivationSteps: [
      'Model the plant transfer function G(s) = K / (tau*s + 1).',
      'Apply unit step input U(s) = 1/s and perform partial fraction expansion.',
      'Invert back to time domain to verify y(tau) reaches 63.2% of final value K.',
      'For closed-loop control, evaluate steady-state error and settling time (approx. 4*tau for 2% band).',
    ],
    industryCase:
      'Thermal chamber controllers tune proportional gain and time constants so wafer annealing ovens hit target temperature within 2% without overshooting sensitive silicon junctions.',
    audioScript:
      'Time constant tau determines how briskly a system settles. At one tau, it reaches 63.2 percent of its target. At four tau, it is within 2 percent of steady state. Drag the sliders in the step-response lab to explore gain and time-constant trade-offs.',
    commonMisconception: {
      id: 'tau-half-life',
      title: 'Confusing time constant tau with 50% rise time',
      description:
        'At t = tau, a first-order exponential reaches 63.2% (1 - 1/e), not 50% of steady-state output.',
      remediation:
        'Memorize the exact checkpoint: t = tau gives 63.2%, t = 3*tau gives 95.0%, and t = 4*tau gives 98.2% settling.',
    },
    labType: 'rc-step',
  },
];

export const ENGINEERING_TRACKS: EngineeringTrack[] = [
  {
    id: 'circuits',
    shortTitle: 'Circuit Theory',
    title: 'AC Circuits, Phasors & RLC Resonance',
    subtitle: 'Traced from Complex Algebra through frequency-domain resonance',
    department: 'Electrical & Electronics',
    conceptIds: ['complex-algebra', 'phasors', 'rlc-resonance'],
    questions: [
      {
        id: 'q-ckt-1',
        conceptId: 'phasors',
        difficulty: 'Foundational',
        prompt:
          'A series AC circuit has R = 30 ohm, inductive reactance X_L = 80 ohm, and capacitive reactance X_C = 40 ohm. What is the magnitude of the total impedance |Z|?',
        hint: 'Inductive and capacitive reactances oppose each other along the imaginary axis before combining with R.',
        prerequisiteTip: 'Review Complex Algebra rectangular-to-polar magnitude formula.',
        options: [
          {
            id: 'a',
            label: '150 ohm (30 + 80 + 40)',
            isCorrect: false,
            misconceptionId: 'scalar-reactance-sum',
            feedback:
              'Classic mal-rule: scalar addition ignores the 90-degree phase shift between R and reactive elements.',
          },
          {
            id: 'b',
            label: '50 ohm (sqrt(30^2 + (80 - 40)^2))',
            isCorrect: true,
            feedback:
              'Correct. Net reactance is +j40 ohm, forming a 3-4-5 right triangle with R = 30 ohm.',
          },
          {
            id: 'c',
            label: '70 ohm (30 + (80 - 40))',
            isCorrect: false,
            misconceptionId: 'scalar-reactance-sum',
            feedback:
              'You subtracted X_C from X_L correctly, but still added the net reactance directly to resistance instead of using Pythagorean vector magnitude.',
          },
        ],
      },
      {
        id: 'q-ckt-2',
        conceptId: 'complex-algebra',
        difficulty: 'Foundational',
        prompt:
          'An impedance evaluates to Z = -3 - j4 ohm (purely mathematical vector check). Which phase angle correctly represents Z?',
        hint: 'Check which quadrant contains negative real AND negative imaginary components.',
        prerequisiteTip: 'Use atan2(b, a), not single-argument atan(b/a).',
        options: [
          {
            id: 'a',
            label: '+53.1 degrees',
            isCorrect: false,
            misconceptionId: 'atan-quadrant',
            feedback:
              'Raw atan((-4)/(-3)) cancels the minus signs and lands in Quadrant I instead of Quadrant III.',
          },
          {
            id: 'b',
            label: '-126.9 degrees',
            isCorrect: true,
            feedback:
              'Correct. Quadrant III angle is 53.1 deg - 180 deg = -126.9 degrees (equivalently +233.1 deg).',
          },
          {
            id: 'c',
            label: '-53.1 degrees',
            isCorrect: false,
            misconceptionId: 'atan-quadrant',
            feedback:
              'That vector lies in Quadrant IV (+3 - j4), not Quadrant III.',
          },
        ],
      },
      {
        id: 'q-ckt-3',
        conceptId: 'rlc-resonance',
        difficulty: 'Applied',
        prompt:
          'A series RLC circuit with a 10 V RMS source operates at exact resonance with quality factor Q = 15. Approximately what is the voltage magnitude across the capacitor?',
        hint: 'Recall V_C and V_L cancel each other in KVL, not individually.',
        prerequisiteTip: 'Review KVL phasor loops at resonance.',
        options: [
          {
            id: 'a',
            label: '0 V, because reactances cancel',
            isCorrect: false,
            misconceptionId: 'res-voltage-limit',
            feedback:
              'Only the sum (V_L + V_C) cancels to zero; each individual element still develops large reactive voltage.',
          },
          {
            id: 'b',
            label: '10 V RMS maximum (cannot exceed source)',
            isCorrect: false,
            misconceptionId: 'res-voltage-limit',
            feedback:
              'In AC circuits with energy storage, individual reactive drops can exceed source voltage while staying out of phase.',
          },
          {
            id: 'c',
            label: '150 V RMS (Q times the source voltage)',
            isCorrect: true,
            feedback:
              'Correct. V_C = Q * V_s = 15 * 10 V = 150 V RMS, canceled in vector sum by V_L = 150 V RMS at opposite phase.',
          },
        ],
      },
    ],
    openEnded: {
      id: 'oe-ckt-1',
      conceptId: 'rlc-resonance',
      title: 'Explain Resonance Voltage Magnification & Safety Trade-off',
      scenario:
        'A junior engineer designs a series RLC bandpass filter driven by a 12 V RMS oscillator. They select a capacitor rated for 25 V, assuming no node can exceed the 12 V source. Explain using phasors why the capacitor may fail at resonance and propose one design adjustment (with trade-off) to keep voltage safe.',
      rubricCriteria:
        'Must explain that at resonance Z = R, current peaks at V/R, V_L and V_C are 180 deg out of phase so their vector sum cancels while individual magnitudes reach Q*V_s. Must propose lowering Q (increasing R or decreasing L/C ratio) and acknowledge the resulting wider bandwidth / lower selectivity trade-off.',
      sampleApproach:
        'At resonance (w_0*L = 1/(w_0*C)), reactive drops cancel in KVL so Z = R and current I = V_s/R peaks. However, |V_C| = I/(w_0*C) = Q * V_s. Even with modest Q = 5, |V_C| hits 60 V RMS, exceeding the 25 V rating. Increasing R lowers Q and peak capacitor stress, though it widens bandwidth and reduces filter selectivity; alternatively, choose a higher voltage-rated capacitor.',
    },
  },
  {
    id: 'statics',
    shortTitle: 'Mechanics & Statics',
    title: 'Equilibrium, Shear Force & Bending Moment',
    subtitle: 'Connected from Free-Body isolation to structural stress sizing',
    department: 'Mechanical & Civil',
    conceptIds: ['equilibrium', 'shear-moment'],
    questions: [
      {
        id: 'q-stat-1',
        conceptId: 'equilibrium',
        difficulty: 'Foundational',
        prompt:
          'A simply supported beam has a pin support at A and a roller at B. A cable pulls the beam diagonally up-and-right at 45 degrees. Which unknown support reactions must appear on the initial FBD?',
        hint: 'Check which degrees of freedom each support physically prevents.',
        prerequisiteTip: 'Pin supports resist both horizontal and vertical translation.',
        options: [
          {
            id: 'a',
            label: 'Only A_y and B_y (beams only carry vertical loads)',
            isCorrect: false,
            misconceptionId: 'missing-pin-component',
            feedback:
              'Ignoring A_x violates Sum(F_x) = 0 whenever any horizontal load component is present.',
          },
          {
            id: 'b',
            label: 'A_x, A_y at the pin, and B_y normal to the roller',
            isCorrect: true,
            feedback:
              'Correct. The pin resists both axes while the roller resists only vertical motion.',
          },
          {
            id: 'c',
            label: 'A_x, A_y, and moment M_A at the pin',
            isCorrect: false,
            misconceptionId: 'missing-pin-component',
            feedback:
              'An ideal pin allows free rotation and cannot develop a reaction moment M_A.',
          },
        ],
      },
      {
        id: 'q-stat-2',
        conceptId: 'shear-moment',
        difficulty: 'Applied',
        prompt:
          'Along a uniformly loaded span, the shear force diagram crosses from +14 kN to -6 kN linearly, while a continuous-support overhang produces M = -42 kN*m vs. midspan M = +18 kN*m. Where does peak normal bending stress occur?',
        hint: 'Normal bending stress magnitude depends on |M| / S, not just positive sagging.',
        prerequisiteTip: 'Sign of M indicates tension vs. compression fiber side.',
        options: [
          {
            id: 'a',
            label: 'Only at midspan (+18 kN*m), because negative moment relieves stress',
            isCorrect: false,
            misconceptionId: 'moment-sign-flip',
            feedback:
              'Negative moment simply flips tension to the top fiber—it creates higher magnitude stress here!',
          },
          {
            id: 'b',
            label: 'At the overhang support where |M| = 42 kN*m (tension on top fibers)',
            isCorrect: true,
            feedback:
              'Correct. Maximum bending stress occurs at the highest magnitude |M|, regardless of sign.',
          },
          {
            id: 'c',
            label: 'Only where shear equals +14 kN',
            isCorrect: false,
            misconceptionId: 'moment-sign-flip',
            feedback:
              'Maximum shear drives transverse shear stress, whereas peak normal bending stress follows |M|_max.',
          },
        ],
      },
    ],
    openEnded: {
      id: 'oe-stat-1',
      conceptId: 'shear-moment',
      title: 'Justify Support Reaction & Peak Bending Location',
      scenario:
        'A cantilever balcony beam carries uniform foot-traffic load w. Explain why the beam is thickest near the wall rather than the free tip, referencing both shear equilibrium and bending moment sign.',
      rubricCriteria:
        'Must identify zero shear and zero moment at the free tip, maximum shear (w*L) and maximum hogging bending moment (-w*L^2/2) at the fixed wall, and explain that top fibers experience tension at the wall so reinforcement/flange material belongs there.',
      sampleApproach:
        'At the free tip, no load acts beyond the cut so V = 0 and M = 0. Moving toward the fixed wall, distributed load accumulates linearly in shear V(x) = w*x and quadratically in bending moment |M(x)| = w*x^2/2, peaking at the wall support. Because the moment is negative (hogging), top fibers are in tension and bottom fibers in compression, requiring deeper cross-section and top tensile reinforcement at the wall.',
    },
  },
  {
    id: 'control',
    shortTitle: 'Signals & Control',
    title: 'Laplace Transform & Step Response',
    subtitle: 'Connecting complex frequency poles to real-time system dynamics',
    department: 'Systems & Automation',
    conceptIds: ['complex-algebra', 'laplace', 'control-response'],
    questions: [
      {
        id: 'q-ctl-1',
        conceptId: 'control-response',
        difficulty: 'Foundational',
        prompt:
          'A thermal oven behaves as a first-order system with time constant tau = 20 s and final step target of 100 C above ambient. What is its temperature rise at t = 20 s?',
        hint: 'Evaluate 1 - e^(-1) rather than assuming linear halfway progress.',
        prerequisiteTip: 'Exponential decay reaches 63.2% at one time constant.',
        options: [
          {
            id: 'a',
            label: '50.0 C (half of the target rise)',
            isCorrect: false,
            misconceptionId: 'tau-half-life',
            feedback:
              'Common confusion between exponential time constant tau and half-life (0.693 * tau).',
          },
          {
            id: 'b',
            label: '63.2 C (1 - e^-1 of the target rise)',
            isCorrect: true,
            feedback:
              'Correct. One time constant reaches 63.2% of steady-state gain; 98.2% settling takes 4*tau = 80 s.',
          },
          {
            id: 'c',
            label: '95.0 C (nearly settled)',
            isCorrect: false,
            misconceptionId: 'tau-half-life',
            feedback:
              '95% settling occurs at t = 3*tau = 60 s, not t = 1*tau.',
          },
        ],
      },
      {
        id: 'q-ctl-2',
        conceptId: 'laplace',
        difficulty: 'Core',
        prompt:
          'A capacitor starts pre-charged to v_C(0^-) = 5 V before a switch closes at t = 0. What happens if you solve the s-domain circuit using a pure transfer function assuming zero initial conditions?',
        hint: 'Inspect L{dv/dt} = s*V(s) - v(0^-).',
        prerequisiteTip: 'Check energy-storage initial conditions before defining transfer functions.',
        options: [
          {
            id: 'a',
            label: 'Nothing changes; Laplace automatically absorbs initial voltage',
            isCorrect: false,
            misconceptionId: 'drop-initial-cond',
            feedback:
              'The transfer function ratio Y(s)/U(s) explicitly assumes all initial conditions equal zero.',
          },
          {
            id: 'b',
            label: 'The predicted transient misses the zero-input natural response offset',
            isCorrect: true,
            feedback:
              'Correct. You must retain the -v_C(0^-)/s term (or equivalent series voltage source) to compute the full response.',
          },
        ],
      },
    ],
    openEnded: {
      id: 'oe-ctl-1',
      conceptId: 'control-response',
      title: 'Diagnose Slow Thermal Settling vs. Actuator Limits',
      scenario:
        'A lab incubator takes 400 seconds to settle within 2% of 37 C (first-order model). Estimate its time constant tau and explain why simply increasing controller gain without bounds is risky in practice.',
      rubricCriteria:
        'Must compute 4*tau = 400 s -> tau = 100 s. Must explain how excessive gain causes actuator saturation, overshoot, or noise amplification / instability in real closed-loop thermal hardware.',
      sampleApproach:
        'Using the 2% settling rule (t_s ≈ 4*tau), a 400 s settling time implies tau ≈ 100 s. Raising proportional gain speeds up response and reduces steady-state error, but overly high gain pushes heaters into saturation, amplifies sensor noise, introduces phase-lag overshoot, and can risk overheating biological samples.',
    },
  },
];

export const INITIAL_FACULTY_COHORT: FacultyInterventionRow[] = [
  {
    id: 'fac-1',
    studentCode: 'EE-27-014',
    track: 'Circuit Theory',
    bottleneckConcept: 'Phasors & Complex Impedance',
    recurringMisconception: 'Adding R, XL, XC as scalar magnitudes',
    attemptsCount: 4,
    calibrationRisk: 'Overconfident Error',
    accessibilityNeeds: 'High Contrast · 125% Text',
    status: 'Open',
  },
  {
    id: 'fac-2',
    studentCode: 'ME-27-031',
    track: 'Mechanics & Statics',
    bottleneckConcept: 'Shear Force & Bending Moment',
    recurringMisconception: 'Confusing negative moment with zero stress',
    attemptsCount: 3,
    calibrationRisk: 'Repeated Mal-Rule',
    accessibilityNeeds: 'Screen Reader · Captions',
    status: 'Open',
  },
  {
    id: 'fac-3',
    studentCode: 'EE-27-049',
    track: 'Signals & Control',
    bottleneckConcept: 'Transient Step Response',
    recurringMisconception: 'Confusing tau with 50% rise time',
    attemptsCount: 2,
    calibrationRisk: 'Hesitant Gap',
    accessibilityNeeds: 'Dyslexia Spacing',
    status: 'Scheduled',
  },
  {
    id: 'fac-4',
    studentCode: 'CS-27-082',
    track: 'Circuit Theory',
    bottleneckConcept: 'Complex Algebra & Euler Form',
    recurringMisconception: 'Ignoring quadrant sign in arctangent phase',
    attemptsCount: 3,
    calibrationRisk: 'Overconfident Error',
    accessibilityNeeds: 'Voice Commands · Keyboard Only',
    status: 'Open',
  },
  {
    id: 'fac-5',
    studentCode: 'EE-27-105',
    track: 'Signals & Control',
    bottleneckConcept: 'Laplace Transforms & s-Domain',
    recurringMisconception: 'Dropping initial conditions',
    attemptsCount: 2,
    calibrationRisk: 'Hesitant Gap',
    accessibilityNeeds: 'Standard Defaults',
    status: 'Resolved',
  },
];
