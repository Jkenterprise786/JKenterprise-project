export interface PlanExercise {
  id: string;
  name: string;
  sets: number;
  reps: string | number;
  restSecs?: number;
  notes?: string;
}

export interface PlanDaySchedule {
  day: number;
  dayName: string;
  title: string;
  type: "workout" | "rest" | "cardio" | "recovery";
  durationMinutes: number;
  targetMuscles: string[];
  workoutId?: string;
  description: string;
  exercises: PlanExercise[];
}

export interface PlanWeek {
  weekNumber: number;
  phaseName: string;
  summary: string;
  focus: string;
  days: PlanDaySchedule[];
}

export interface DetailedWorkoutPlan {
  id: string;
  name: string;
  tagline: string;
  description: string;
  duration: number; // in weeks
  workoutsPerWeek: number;
  level: "beginner" | "intermediate" | "advanced";
  category: string;
  equipment: string[];
  goals: string[];
  popularity: number;
  rating: number;
  reviewCount: number;
  caloriesBurnEstimateWeekly: number;
  coach: {
    name: string;
    title: string;
    avatar: string;
  };
  highlights: string[];
  prerequisites?: string[];
  nutritionTips: string[];
  weeks: PlanWeek[];
}

export const DETAILED_WORKOUT_PLANS: Record<string, DetailedWorkoutPlan> = {
  "plan-4": {
    id: "plan-4",
    name: "Strength & Conditioning Pro",
    tagline: "Build elite power, barbell mastery, and peak athletic durability",
    description:
      "A periodized 12-week comprehensive strength and conditioning program designed for intermediate to advanced athletes. Combines heavy compound barbell lifting, explosive plyometrics, and metabolic conditioning for total athletic dominance.",
    duration: 12,
    workoutsPerWeek: 4,
    level: "advanced",
    category: "Strength",
    equipment: ["Barbell & Plates", "Dumbbells", "Flat/Incline Bench", "Squat Rack", "Pull-up Bar"],
    goals: ["Maximal Strength (1RM)", "Muscle Hypertrophy", "Power Output", "Structural Joint Integrity"],
    popularity: 94,
    rating: 4.9,
    reviewCount: 382,
    caloriesBurnEstimateWeekly: 2800,
    coach: {
      name: "Marcus Vance, CSCS",
      title: "Head Strength & Olympic Performance Coach",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    },
    highlights: [
      "12-week wave-loading progressive overload structure",
      "Powerlifting Big 3 (Squat, Bench, Deadlift) specialization",
      "Velocity & tempo prescription for maximum neurological drive",
      "Integrated deload and taper weeks before 1RM testing",
    ],
    prerequisites: [
      "Minimum 6 months of consistent free-weight barbell training",
      "Proficient squat and deadlift mechanics under load",
      "Access to Olympic barbell and adjustable weight plates",
    ],
    nutritionTips: [
      "Maintain a 200–300 kcal surplus on heavy lifting days to fuel muscle synthesis.",
      "Consume 1.8g to 2.2g of protein per kg of bodyweight daily.",
      "Target 40–50g fast-acting carbohydrates 45 minutes pre-workout for glycogen replenishment.",
    ],
    weeks: [
      {
        weekNumber: 1,
        phaseName: "Phase 1: Structural Accumulation & Baseline Testing",
        summary: "Establish baseline working loads, dial in eccentric control, and prime motor patterns.",
        focus: "Volume Accumulation (70–75% 1RM)",
        days: [
          {
            day: 1,
            dayName: "Monday",
            title: "Heavy Lower Body Power (Squat Focus)",
            type: "workout",
            durationMinutes: 60,
            targetMuscles: ["Quadriceps", "Glutes", "Hamstrings", "Core"],
            workoutId: "1",
            description: "High-intensity back squats paired with unilateral hamstring work and core stability.",
            exercises: [
              { id: "e1", name: "Barbell Back Squat", sets: 4, reps: "6-8", restSecs: 180, notes: "RPE 7.5. Focus on depth and explosive upward drive." },
              { id: "e2", name: "Romanian Deadlift (Dumbbells)", sets: 3, reps: "10-12", restSecs: 90, notes: "Slow 3-second eccentric stretch on hamstrings." },
              { id: "e3", name: "Bulgarian Split Squats", sets: 3, reps: "8/leg", restSecs: 90, notes: "Drive through lead heel, upright torso." },
              { id: "e4", name: "Standing Calf Raises", sets: 4, reps: "15", restSecs: 60, notes: "Full 2-second pause at bottom stretch." },
              { id: "e5", name: "Hanging Leg Raises", sets: 3, reps: "12-15", restSecs: 60, notes: "Controlled core contraction without swinging." },
            ],
          },
          {
            day: 2,
            dayName: "Tuesday",
            title: "Upper Body Horizontal Strength (Bench & Row)",
            type: "workout",
            durationMinutes: 55,
            targetMuscles: ["Chest", "Upper Back", "Lats", "Triceps"],
            workoutId: "2",
            description: "Barbell bench press paired with heavy pendlay rows and shoulder stability work.",
            exercises: [
              { id: "e6", name: "Barbell Flat Bench Press", sets: 4, reps: "6", restSecs: 150, notes: "Touch sternum with control, drive through floor." },
              { id: "e7", name: "Bent-Over Barbell Rows", sets: 4, reps: "8", restSecs: 120, notes: "45-degree torso angle, pull to navel." },
              { id: "e8", name: "Incline DB Dumbbell Press", sets: 3, reps: "10", restSecs: 90, notes: "30-degree bench angle for upper chest emphasis." },
              { id: "e9", name: "Chest-Supported T-Bar Rows", sets: 3, reps: "12", restSecs: 75, notes: "Squeeze scapulae together at peak." },
              { id: "e10", name: "Overhead Rope Triceps Extensions", sets: 3, reps: "12-15", restSecs: 60, notes: "Full elbow extension." },
            ],
          },
          {
            day: 3,
            dayName: "Wednesday",
            title: "Active Recovery & Mobility Flow",
            type: "recovery",
            durationMinutes: 25,
            targetMuscles: ["Hips", "Thoracic Spine", "Ankles"],
            description: "Targeted myofascial release, hip openers, and dynamic thoracic rotation.",
            exercises: [
              { id: "e11", name: "90/90 Hip Mobility Flow", sets: 2, reps: "60s per side", notes: "Gentle breathing into internal/external hip rotators." },
              { id: "e12", name: "World's Greatest Stretch", sets: 2, reps: "8 reps/side", notes: "Elbow to instep, reach to ceiling." },
              { id: "e13", name: "Cat-Cow Spine Floss", sets: 2, reps: "12 slow reps", notes: "Synchronize spinal articulation with breath." },
            ],
          },
          {
            day: 4,
            dayName: "Thursday",
            title: "Deadlift Posterior Chain & Vertical Pull",
            type: "workout",
            durationMinutes: 65,
            targetMuscles: ["Lower Back", "Glutes", "Hamstrings", "Lats", "Traps"],
            workoutId: "3",
            description: "Conventional or sumo deadlift testing paired with weighted pull-ups and lateral delts.",
            exercises: [
              { id: "e14", name: "Conventional Barbell Deadlift", sets: 4, reps: "5", restSecs: 180, notes: "Pack lats, wedge hips, break floor smoothly." },
              { id: "e15", name: "Weighted Pull-Ups / Lat Pulldown", sets: 4, reps: "6-8", restSecs: 120, notes: "Full lockout at bottom, chin over bar." },
              { id: "e16", name: "Barbell Hip Thrusts", sets: 3, reps: "10", restSecs: 90, notes: "2-second contraction at peak extension." },
              { id: "e17", name: "Dumbbell Lateral Raises", sets: 4, reps: "15", restSecs: 60, notes: "Lead with elbows, strict posture." },
              { id: "e18", name: "Incline DB Hammer Curls", sets: 3, reps: "12", restSecs: 60, notes: "Target brachialis and forearm grip." },
            ],
          },
          {
            day: 5,
            dayName: "Friday",
            title: "Overhead Press & Athletic Conditioning",
            type: "workout",
            durationMinutes: 50,
            targetMuscles: ["Shoulders", "Upper Chest", "Triceps", "Core"],
            workoutId: "4",
            description: "Standing overhead strict press combined with high-density supersets.",
            exercises: [
              { id: "e19", name: "Standing Barbell Overhead Press (OHP)", sets: 4, reps: "6", restSecs: 150, notes: "Glutes squeezed, press straight path." },
              { id: "e20", name: "Dips (Bodyweight or Weighted)", sets: 3, reps: "8-10", restSecs: 90, notes: "Slight forward lean for chest/shoulder activation." },
              { id: "e21", name: "Face Pulls with Cable/Band", sets: 4, reps: "15-20", restSecs: 60, notes: "External rotation at peak to save rotator cuff." },
              { id: "e22", name: "Farmer's Heavy Dumbbell Walks", sets: 4, reps: "40 meters", restSecs: 90, notes: "Tall chest, no swaying, strong grip." },
            ],
          },
          {
            day: 6,
            dayName: "Saturday",
            title: "Optional Zone 2 Cardio / Outdoor Walk",
            type: "cardio",
            durationMinutes: 40,
            targetMuscles: ["Cardiovascular System", "Mitochondrial Base"],
            description: "Low-intensity steady state (LISS) run, cycle, or brisk ruck at 60-70% max HR.",
            exercises: [
              { id: "e23", name: "Zone 2 Steady State Cardio", sets: 1, reps: "40 mins", notes: "Nasal breathing pace. Promotes recovery without muscle breakdown." },
            ],
          },
          {
            day: 7,
            dayName: "Sunday",
            title: "Full Rest & CNS Recharge",
            type: "rest",
            durationMinutes: 0,
            targetMuscles: ["Full Body"],
            description: "Complete rest day. Focus on quality sleep, hydration, and nutrition preparation for the week ahead.",
            exercises: [],
          },
        ],
      },
      {
        weekNumber: 2,
        phaseName: "Phase 1: Volume & Density Progression",
        summary: "Increase total volume with additional sets and reduced rest periods on accessory lifts.",
        focus: "Volume Progression (75% 1RM)",
        days: [
          {
            day: 1,
            dayName: "Monday",
            title: "Heavy Lower Body Volume (Squat Focus)",
            type: "workout",
            durationMinutes: 60,
            targetMuscles: ["Quadriceps", "Glutes", "Hamstrings"],
            workoutId: "1",
            description: "Add 2.5kg to primary squat working sets or 1 rep per set.",
            exercises: [
              { id: "e1", name: "Barbell Back Squat", sets: 4, reps: "8", restSecs: 180 },
              { id: "e2", name: "Romanian Deadlift", sets: 3, reps: "12", restSecs: 90 },
              { id: "e3", name: "Walking Dumbbell Lunges", sets: 3, reps: "12/leg", restSecs: 90 },
            ],
          },
          {
            day: 2,
            dayName: "Tuesday",
            title: "Upper Body Hypertrophy (Bench & Rows)",
            type: "workout",
            durationMinutes: 55,
            targetMuscles: ["Chest", "Back", "Arms"],
            workoutId: "2",
            description: "Targeted upper body density and muscular fatigue.",
            exercises: [
              { id: "e6", name: "Barbell Flat Bench Press", sets: 4, reps: "8", restSecs: 150 },
              { id: "e7", name: "Chest-Supported Row", sets: 4, reps: "10", restSecs: 90 },
            ],
          },
          {
            day: 3,
            dayName: "Wednesday",
            title: "Active Recovery & Mobility",
            type: "recovery",
            durationMinutes: 20,
            targetMuscles: ["Full Body"],
            description: "Gentle restorative stretching.",
            exercises: [],
          },
          {
            day: 4,
            dayName: "Thursday",
            title: "Deadlift Power & Upper Back",
            type: "workout",
            durationMinutes: 60,
            targetMuscles: ["Posterior Chain", "Back"],
            workoutId: "3",
            description: "Deadlift intensity increase with pause reps.",
            exercises: [
              { id: "e14", name: "Barbell Deadlift", sets: 4, reps: "5", restSecs: 180 },
            ],
          },
          {
            day: 5,
            dayName: "Friday",
            title: "Overhead Press & Core",
            type: "workout",
            durationMinutes: 50,
            targetMuscles: ["Shoulders", "Core"],
            workoutId: "4",
            description: "Strict press progression.",
            exercises: [
              { id: "e19", name: "Standing Overhead Press", sets: 4, reps: "6", restSecs: 120 },
            ],
          },
          {
            day: 6,
            dayName: "Saturday",
            title: "Aerobic Recovery",
            type: "cardio",
            durationMinutes: 30,
            targetMuscles: ["Heart"],
            description: "Zone 2 recovery cycling or walk.",
            exercises: [],
          },
          {
            day: 7,
            dayName: "Sunday",
            title: "Rest Day",
            type: "rest",
            durationMinutes: 0,
            targetMuscles: ["Full Body"],
            description: "Rest and recover.",
            exercises: [],
          },
        ],
      },
    ],
  },
  "plan-1": {
    id: "plan-1",
    name: "30-Day Full Body Transform",
    tagline: "High-energy progressive overload for rapid body composition change",
    description:
      "A complete 4-week full-body transformation system combining resistance training, metabolic circuits, and active recovery days. Designed to shred body fat while building lean functional muscle.",
    duration: 4,
    workoutsPerWeek: 5,
    level: "intermediate",
    category: "Strength",
    equipment: ["Dumbbells", "Resistance Bands", "Yoga Mat"],
    goals: ["Muscle Hypertrophy", "Fat Loss", "Core Tightening", "Metabolic Conditioning"],
    popularity: 95,
    rating: 4.8,
    reviewCount: 512,
    caloriesBurnEstimateWeekly: 2500,
    coach: {
      name: "Elena Rostova",
      title: "Master Functional Trainer & Nutrition Specialist",
      avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
    },
    highlights: [
      "Full-body split prioritizing multi-joint compound movements",
      "Integrated metabolic burnout intervals at the end of each lift",
      "Weekly progression in tempo and total work density",
    ],
    prerequisites: [
      "Basic familiarity with dumbbell squats, presses, and rows",
      "Ability to perform 30 minutes of moderate activity",
    ],
    nutritionTips: [
      "Maintain a 300 kcal deficit for fat loss goals, or eat at maintenance for recomp.",
      "Hydrate with 3+ liters of water daily with added electrolytes.",
    ],
    weeks: [
      {
        weekNumber: 1,
        phaseName: "Week 1: Metabolic Foundation",
        summary: "Ignite calorie burn, master core mechanics, and establish lifting cadence.",
        focus: "Full-Body Activation",
        days: [
          {
            day: 1,
            dayName: "Monday",
            title: "Full Body Push & Quad Ignition",
            type: "workout",
            durationMinutes: 45,
            targetMuscles: ["Quads", "Chest", "Triceps", "Abs"],
            workoutId: "1",
            description: "High-tempo goblet squats, pushups, and DB presses.",
            exercises: [
              { id: "e101", name: "Dumbbell Goblet Squats", sets: 3, reps: "12-15", restSecs: 60 },
              { id: "e102", name: "Standard / Incline Push-ups", sets: 3, reps: "10-12", restSecs: 60 },
              { id: "e103", name: "Dumbbell Shoulder Press", sets: 3, reps: "12", restSecs: 60 },
              { id: "e104", name: "Plank with Shoulder Taps", sets: 3, reps: "45s", restSecs: 45 },
            ],
          },
          {
            day: 2,
            dayName: "Tuesday",
            title: "Full Body Pull & Hamstring Power",
            type: "workout",
            durationMinutes: 45,
            targetMuscles: ["Hamstrings", "Back", "Biceps"],
            workoutId: "2",
            description: "Dumbbell deadlifts, bent-over rows, and hammer curls.",
            exercises: [
              { id: "e105", name: "Dumbbell Romanian Deadlifts", sets: 3, reps: "12", restSecs: 60 },
              { id: "e106", name: "Dual DB Bent-Over Rows", sets: 3, reps: "12", restSecs: 60 },
              { id: "e107", name: "Standing Alternating Bicep Curls", sets: 3, reps: "12", restSecs: 45 },
            ],
          },
          {
            day: 3,
            dayName: "Wednesday",
            title: "HIIT Core & Calorie Blitz",
            type: "cardio",
            durationMinutes: 30,
            targetMuscles: ["Core", "Full Body"],
            workoutId: "3",
            description: "Tabata style mountain climbers, burpees, and bicycle crunches.",
            exercises: [
              { id: "e108", name: "Mountain Climbers", sets: 4, reps: "40s on / 20s off" },
              { id: "e109", name: "Bicycle Crunches", sets: 4, reps: "40s on / 20s off" },
            ],
          },
          {
            day: 4,
            dayName: "Thursday",
            title: "Lower Body Sculpt & Glute Burn",
            type: "workout",
            durationMinutes: 45,
            targetMuscles: ["Glutes", "Hamstrings", "Calves"],
            workoutId: "1",
            description: "Glute bridges, lateral lunges, and calf raises.",
            exercises: [
              { id: "e110", name: "Dumbbell Glute Bridges", sets: 4, reps: "15", restSecs: 60 },
              { id: "e111", name: "Alternating Reverse Lunges", sets: 3, reps: "10/leg", restSecs: 60 },
            ],
          },
          {
            day: 5,
            dayName: "Friday",
            title: "Upper Body Hypertrophy & Arms",
            type: "workout",
            durationMinutes: 45,
            targetMuscles: ["Chest", "Back", "Shoulders", "Arms"],
            workoutId: "2",
            description: "Chest flyes, lat rows, tricep kickbacks.",
            exercises: [
              { id: "e112", name: "Floor DB Chest Flyes", sets: 3, reps: "12", restSecs: 60 },
              { id: "e113", name: "Overhead DB Triceps Extension", sets: 3, reps: "15", restSecs: 45 },
            ],
          },
          {
            day: 6,
            dayName: "Saturday",
            title: "Active Recovery & Mobility Walk",
            type: "recovery",
            durationMinutes: 30,
            targetMuscles: ["Full Body"],
            description: "Full body foam rolling and light outdoor stroll.",
            exercises: [],
          },
          {
            day: 7,
            dayName: "Sunday",
            title: "Rest Day",
            type: "rest",
            durationMinutes: 0,
            targetMuscles: ["Full Body"],
            description: "Rest and nourish for the week ahead.",
            exercises: [],
          },
        ],
      },
    ],
  },
  "plan-2": {
    id: "plan-2",
    name: "Beginner Fitness Starter",
    tagline: "Build foundational fitness, healthy daily habits, and injury resilience",
    description:
      "An 8-week gentle, confidence-building program crafted for anyone starting or restarting their fitness journey. Zero complicated equipment needed — learn proper movement patterns at your own pace.",
    duration: 8,
    workoutsPerWeek: 3,
    level: "beginner",
    category: "General Fitness",
    equipment: ["No Equipment (Bodyweight Only)", "Optional Chair / Mat"],
    goals: ["Habit Building", "Joint Mobility", "General Energy", "Weight Management"],
    popularity: 88,
    rating: 4.9,
    reviewCount: 429,
    caloriesBurnEstimateWeekly: 1400,
    coach: {
      name: "David Kim, CPT",
      title: "Senior Wellness Coach",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    },
    highlights: [
      "Guided video cues for every movement pattern",
      "Low impact, gentle on knees and lower back",
      "Only 3 focused sessions per week to fit any busy schedule",
    ],
    prerequisites: ["None! Accessible for all baseline fitness levels."],
    nutritionTips: [
      "Focus on adding a colorful vegetable to every meal.",
      "Drink one glass of water first thing every morning.",
    ],
    weeks: [
      {
        weekNumber: 1,
        phaseName: "Week 1: Movement Familiarization",
        summary: "Master chair squats, wall pushups, and gentle core activation.",
        focus: "Foundational Form & Breathing",
        days: [
          {
            day: 1,
            dayName: "Monday",
            title: "Total Body Intro A",
            type: "workout",
            durationMinutes: 30,
            targetMuscles: ["Legs", "Chest", "Core"],
            workoutId: "1",
            description: "Gentle bodyweight circuits with generous rest intervals.",
            exercises: [
              { id: "e201", name: "Box / Chair Squats", sets: 3, reps: "10", restSecs: 90 },
              { id: "e202", name: "Incline / Wall Push-ups", sets: 3, reps: "8-10", restSecs: 90 },
              { id: "e203", name: "Dead Bug Core Bracing", sets: 3, reps: "6/side", restSecs: 60 },
            ],
          },
          {
            day: 2,
            dayName: "Tuesday",
            title: "Rest & Hydrate",
            type: "rest",
            durationMinutes: 0,
            targetMuscles: ["Recovery"],
            description: "Rest and light walking.",
            exercises: [],
          },
          {
            day: 3,
            dayName: "Wednesday",
            title: "Total Body Intro B",
            type: "workout",
            durationMinutes: 30,
            targetMuscles: ["Back", "Glutes", "Posture"],
            workoutId: "2",
            description: "Doorframe rows, glute bridges, and bird-dog stability.",
            exercises: [
              { id: "e204", name: "Floor Glute Bridges", sets: 3, reps: "12", restSecs: 60 },
              { id: "e205", name: "Bird-Dog Core Balance", sets: 3, reps: "8/side", restSecs: 60 },
            ],
          },
          {
            day: 4,
            dayName: "Thursday",
            title: "Rest & Stretch",
            type: "recovery",
            durationMinutes: 15,
            targetMuscles: ["Full Body"],
            description: "Gentle full body stretching.",
            exercises: [],
          },
          {
            day: 5,
            dayName: "Friday",
            title: "Total Body Intro C (Cardio & Flow)",
            type: "workout",
            durationMinutes: 30,
            targetMuscles: ["Cardio", "Legs", "Arms"],
            workoutId: "3",
            description: "Step jacks, high knees marching, and wall sits.",
            exercises: [
              { id: "e206", name: "Wall Sit Hold", sets: 3, reps: "30s", restSecs: 60 },
              { id: "e207", name: "Marching in Place with Arm Reach", sets: 3, reps: "45s", restSecs: 45 },
            ],
          },
          {
            day: 6,
            dayName: "Saturday",
            title: "Weekend Nature Walk",
            type: "cardio",
            durationMinutes: 30,
            targetMuscles: ["Heart"],
            description: "Casual 20–30 minute walk outdoors.",
            exercises: [],
          },
          {
            day: 7,
            dayName: "Sunday",
            title: "Rest Day",
            type: "rest",
            durationMinutes: 0,
            targetMuscles: ["Full Body"],
            description: "Rest and congratulate yourself on finishing Week 1!",
            exercises: [],
          },
        ],
      },
    ],
  },
  "plan-3": {
    id: "plan-3",
    name: "Advanced HIIT Challenge",
    tagline: "Maximum cardiovascular conditioning, speed, and anaerobic threshold",
    description:
      "A high-octane 6-week anaerobic conditioning program utilizing EMOMs (Every Minute On the Minute), Tabata intervals, and plyometric drills. Built to maximize VO2 max and burn calories around the clock.",
    duration: 6,
    workoutsPerWeek: 4,
    level: "advanced",
    category: "HIIT",
    equipment: ["Jump Rope", "Timer", "Bodyweight / Mat"],
    goals: ["Cardiovascular Capacity (VO2 Max)", "Speed & Agility", "Accelerated Fat Burn"],
    popularity: 82,
    rating: 4.7,
    reviewCount: 295,
    caloriesBurnEstimateWeekly: 3200,
    coach: {
      name: "Tasha Williams",
      title: "Elite Sprint & Conditioning Specialist",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    },
    highlights: [
      "Scientific 2:1 work-to-rest ratio intervals for EPOC afterburn",
      "Dynamic jump rope coordination and explosive jumps",
      "Heart rate zone tracking and anaerobic threshold benchmarks",
    ],
    prerequisites: [
      "Solid aerobic base and good joint landing mechanics",
      "Medical clearance for high-intensity cardiovascular training",
    ],
    nutritionTips: [
      "Prioritize rapid carb replenishment post-session.",
      "Electrolyte supplementation is crucial during high sweat sessions.",
    ],
    weeks: [
      {
        weekNumber: 1,
        phaseName: "Week 1: Interval Shock",
        summary: "Prime fast-twitch muscle fibers and push aerobic thresholds.",
        focus: "High-Intensity Interval Intervals",
        days: [
          {
            day: 1,
            dayName: "Monday",
            title: "Sprint & Plyo Ignition",
            type: "workout",
            durationMinutes: 35,
            targetMuscles: ["Full Body", "Heart", "Calves"],
            workoutId: "1",
            description: "Jump rope double-under drills, tuck jumps, and burpee broad jumps.",
            exercises: [
              { id: "e301", name: "Speed Jump Rope", sets: 5, reps: "60s on / 30s rest" },
              { id: "e302", name: "Plyometric Tuck Jumps", sets: 4, reps: "10 reps" },
              { id: "e303", name: "Chest-to-Floor Burpees", sets: 4, reps: "12 reps" },
            ],
          },
          {
            day: 2,
            dayName: "Tuesday",
            title: "Core & Speed Circuit",
            type: "workout",
            durationMinutes: 30,
            targetMuscles: ["Core", "Shoulders"],
            workoutId: "2",
            description: "High-speed mountain climbers, hollow body holds, and plank jacks.",
            exercises: [
              { id: "e304", name: "Plank Jacks", sets: 4, reps: "45s" },
              { id: "e305", name: "Sprinter Sit-Ups", sets: 4, reps: "20" },
            ],
          },
          {
            day: 3,
            dayName: "Wednesday",
            title: "Active Recovery & Mobility",
            type: "recovery",
            durationMinutes: 20,
            targetMuscles: ["Ankles", "Calves", "Hips"],
            description: "Joint release and lower leg recovery.",
            exercises: [],
          },
          {
            day: 4,
            dayName: "Thursday",
            title: "Tabata Inferno Full Body",
            type: "workout",
            durationMinutes: 30,
            targetMuscles: ["Full Body"],
            workoutId: "3",
            description: "20 seconds all-out max effort, 10 seconds rest × 8 rounds per movement.",
            exercises: [
              { id: "e306", name: "Jump Squats", sets: 8, reps: "20s on / 10s off" },
              { id: "e307", name: "Clap / Explosive Push-Ups", sets: 8, reps: "20s on / 10s off" },
            ],
          },
          {
            day: 5,
            dayName: "Friday",
            title: "EMOM Metabolic Blast",
            type: "workout",
            durationMinutes: 30,
            targetMuscles: ["Full Body"],
            workoutId: "4",
            description: "Every minute on the minute challenge.",
            exercises: [
              { id: "e308", name: "Minute 1: 15 Kettlebell/DB Swings", sets: 1, reps: "EMOM" },
              { id: "e309", name: "Minute 2: 12 Burpees", sets: 1, reps: "EMOM" },
            ],
          },
          {
            day: 6,
            dayName: "Saturday",
            title: "Zone 2 Flush",
            type: "cardio",
            durationMinutes: 35,
            targetMuscles: ["Lungs", "Heart"],
            description: "Gentle recovery jog or cycle.",
            exercises: [],
          },
          {
            day: 7,
            dayName: "Sunday",
            title: "Rest Day",
            type: "rest",
            durationMinutes: 0,
            targetMuscles: ["Full Body"],
            description: "Rest and recover.",
            exercises: [],
          },
        ],
      },
    ],
  },
};

/**
 * Returns detailed workout plan by id, or generates a dynamic detailed plan fallback
 */
export function getDetailedWorkoutPlan(planId: string): DetailedWorkoutPlan {
  if (DETAILED_WORKOUT_PLANS[planId]) {
    return DETAILED_WORKOUT_PLANS[planId];
  }

  // Format dynamic fallback
  const formattedTitle = planId
    .replace(/^plan-/, "Custom Training Plan ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    id: planId,
    name: formattedTitle,
    tagline: "Structured AI-guided training protocol for optimal fitness progression",
    description: `A customized training plan structured to deliver progressive adaptation, balance, and athletic longevity over multiple weeks.`,
    duration: 6,
    workoutsPerWeek: 4,
    level: "intermediate",
    category: "Custom",
    equipment: ["Dumbbells", "Resistance Bands"],
    goals: ["Functional Strength", "Endurance", "Cardiovascular Fitness"],
    popularity: 89,
    rating: 4.8,
    reviewCount: 142,
    caloriesBurnEstimateWeekly: 2200,
    coach: {
      name: "FitFusion AI Coach",
      title: "Master Adaptive Fitness Coach",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    },
    highlights: [
      "Customized progression curve tuned to your fitness level",
      "Balance of strength, core stability, and cardio endurance",
      "Dynamic recovery recommendations based on your activity data",
    ],
    prerequisites: ["Basic mobility and clearance for physical exercise."],
    nutritionTips: [
      "Eat a balanced meal containing protein and complex carbs within 2 hours of training.",
      "Stay hydrated consistently throughout the day.",
    ],
    weeks: [
      {
        weekNumber: 1,
        phaseName: "Week 1: Introduction & Technique",
        summary: "Focus on establishing clean movement patterns and steady pacing.",
        focus: "Foundation & Adaptation",
        days: [
          {
            day: 1,
            dayName: "Monday",
            title: "Day 1: Full Body Foundation",
            type: "workout",
            durationMinutes: 45,
            targetMuscles: ["Chest", "Quads", "Core"],
            workoutId: "1",
            description: "Compound strength movements targeting major muscle groups.",
            exercises: [
              { id: "e1", name: "Bodyweight / Weighted Squats", sets: 3, reps: "12", restSecs: 60 },
              { id: "e2", name: "Push-ups / Chest Press", sets: 3, reps: "10", restSecs: 60 },
              { id: "e3", name: "Plank Hold", sets: 3, reps: "45s", restSecs: 45 },
            ],
          },
          {
            day: 2,
            dayName: "Tuesday",
            title: "Day 2: Posterior Chain & Pull",
            type: "workout",
            durationMinutes: 45,
            targetMuscles: ["Back", "Hamstrings", "Biceps"],
            workoutId: "2",
            description: "Upper back pulling and hip hinge movements.",
            exercises: [
              { id: "e4", name: "Dumbbell Rows", sets: 3, reps: "12", restSecs: 60 },
              { id: "e5", name: "Romanian Deadlifts", sets: 3, reps: "12", restSecs: 60 },
            ],
          },
          {
            day: 3,
            dayName: "Wednesday",
            title: "Day 3: Active Rest & Recovery Flow",
            type: "recovery",
            durationMinutes: 20,
            targetMuscles: ["Full Body"],
            description: "Restorative stretching and mobility work.",
            exercises: [],
          },
          {
            day: 4,
            dayName: "Thursday",
            title: "Day 4: Core & Conditioning",
            type: "workout",
            durationMinutes: 40,
            targetMuscles: ["Core", "Cardio"],
            workoutId: "3",
            description: "High-energy interval training and core bracing.",
            exercises: [
              { id: "e6", name: "Mountain Climbers", sets: 4, reps: "30s" },
              { id: "e7", name: "Bicycle Crunches", sets: 3, reps: "15/side" },
            ],
          },
          {
            day: 5,
            dayName: "Friday",
            title: "Day 5: Total Body Circuit",
            type: "workout",
            durationMinutes: 45,
            targetMuscles: ["Full Body"],
            workoutId: "1",
            description: "Full body circuit to cap off the training week.",
            exercises: [
              { id: "e8", name: "Dumbbell Lunges", sets: 3, reps: "10/leg" },
              { id: "e9", name: "Dumbbell Shoulder Press", sets: 3, reps: "12" },
            ],
          },
          {
            day: 6,
            dayName: "Saturday",
            title: "Day 6: Low Intensity Cardio / Walk",
            type: "cardio",
            durationMinutes: 30,
            targetMuscles: ["Heart"],
            description: "Casual 30 minute outdoor walk or cycle.",
            exercises: [],
          },
          {
            day: 7,
            dayName: "Sunday",
            title: "Day 7: Full Rest Day",
            type: "rest",
            durationMinutes: 0,
            targetMuscles: ["Recovery"],
            description: "Complete rest day to allow muscle tissue repair.",
            exercises: [],
          },
        ],
      },
    ],
  };
}
