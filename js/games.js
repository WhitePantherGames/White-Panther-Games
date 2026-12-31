const GAMES = [
  {
    id: "stickman-inferno",
    title: "Stickman Inferno",
    category: "Action",
    featured: true,
    thumbnail: "assets/thumbnails/image_de26858a.jpg",
    url: "games/stickman-inferno/index.html",
    description: "Controls: A/D to move, Space to jump, W to fly, Left Click to shoot fireballs, Q for Plasma Orb, F for Laser."
  },
  {
    id: "daily-guess",
    title: "Daily Movie & Song Guess",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/daily-guess/favicon.png",
    url: "games/daily-guess/index.html",
    description: "Guess today's mystery movie or song in 5 tries! Each wrong guess or skip unlocks a new clue."
  },
    {
    id: "daily-math",
    title: "Daily Number Crunch",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/daily-math/favicon.png",
    url: "games/daily-math/index.html",
    description: "Solve today's hidden 8-character math equation in 6 tries! Resets daily at midnight."
  },
  {
    id: "country-quiz",
    title: "Country & Flag Quiz",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/country-quiz/favicon.png",
    url: "games/country-quiz/index.html",
    description: "Test your world geography with Flags, Capitals, and Landmarks in Endless Streak or Daily 10 mode!"
  },
  {
    id: "daily-word",
    title: "Daily Word Grid",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/daily-word/favicon.png",
    url: "games/daily-word/index.html",
    description: "Crack today's 4-letter or 5-letter mystery word in 6 tries—or play non-stop in Unlimited mode!"
  },
    {
    id: "brick-breaker",
    title: "Neon Brick Breaker",
    category: "Arcade",
    featured: true,
    thumbnail: "games/brick-breaker/favicon.svg",
    url: "games/brick-breaker/index.html",
    description: "Smash glowing neon bricks, catch power-ups, and clear endless levels! Drag or use Mouse / Arrow keys."
  },
    {
    id: "panther-brawl",
    title: "Panther Brawl",
    category: "Action",
    featured: true,
    thumbnail: "games/panther-brawl/favicon.svg",
    url: "games/panther-brawl/index.html",
    description: "Battle Shadow Bot or a friend in 2-Player mode with punches, kicks, shields, and energy blasts!"
  },
    {
    id: "panther-glide",
    title: "Panther Glide",
    category: "Arcade",
    featured: true,
    thumbnail: "games/panther-glide/favicon.svg",
    url: "games/panther-glide/index.html",
    description: "Tap or press Space to boost through glowing laser gates and collect bonus energy orbs!"
  },
    {
    id: "neon-snake",
    title: "Neon Snake",
    category: "Arcade",
    featured: true,
    thumbnail: "games/neon-snake/favicon.svg",
    url: "games/neon-snake/index.html",
    description: "Slither across the neon grid, eat golden bonus orbs, and test your reflexes in Normal or Turbo mode!"
  },
    {
    id: "neon-2048",
    title: "Neon 2048",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/neaon-2048/favicon.svg",
    url: "games/neaon-2048/index.html",
    description: "Slide and merge glowing number tiles to reach 2048! Includes Undo move and auto-save."
  },
    {
    id: "car-racing",
    title: "Neon Turbo Drift",
    category: "Car",
    featured: true,
    thumbnail: "games/car-racing/favicon.svg",
    url: "games/car-racing/index.html",
    description: "Weave through 3 lanes of neon highway traffic, collect turbo coins & shields, and hit Gear 6!"
  },
    {
    id: "cyber-arena-3d",
    title: "Cyber Arena 3D",
    category: "Action",
    featured: true,
    thumbnail: "games/cyber-arena-3d/favicon.svg",
    url: "games/cyber-arena-3d/index.html",
    description: "Step into a 3D neon battle arena! Fight Cyber Bot or a friend in 2-Player mode with 3D movement, shields, and plasma blasts."
  },
    {
    id: "slope-dash",
    title: "Slope Dash 3D",
    category: "Arcade",
    featured: true,
    thumbnail: "games/slope-dash/favicon.svg",
    url: "games/slope-dash/index.html",
    description: "Steer a high-speed neon orb down an endless 3D ramp! Dodge red barriers and hit cyan boost pads."
  },
    {
    id: "cube-dash",
    title: "Cyber Cube Dash",
    category: "Arcade",
    featured: true,
    thumbnail: "games/cube-dash/favicon.svg",
    url: "games/cube-dash/index.html",
    description: "One-button neon rhythm jumper! Leap over spikes and platforms across 5 color-shifting stages."
  }




  ,{
    id: "galaxy-star-shooter",
    title: "Galaxy Star Shooter",
    category: "Arcade",
    featured: true,
    thumbnail: "games/galaxy-star-shooter/favicon.svg",
    url: "games/galaxy-star-shooter/index.html",
    description: "Pilot your starship through a hazardous galaxy, blast incoming meteors and enemy starfighters, and collect power-ups in this high-octane arcade space shooter!"
  }
  ,{
    id: "neon-air-hockey",
    title: "Neon Air Hockey",
    category: "2 Player",
    featured: true,
    thumbnail: "games/neon-air-hockey/favicon.svg",
    url: "games/neon-air-hockey/index.html",
    description: "Fast-paced retro 2-player arcade air hockey with glowing neon physics and synthetic audio."
  }
  ,{
    id: "cyber-tower-defense",
    title: "Cyber Tower Defense",
    category: "Action",
    featured: true,
    thumbnail: "games/cyber-tower-defense/favicon.svg",
    url: "games/cyber-tower-defense/index.html",
    description: "Defend the core from waves of corrupting glitches by placing defensive turrets and fighting directly using keyboard and touch controls."
  }
  ,{
    id: "neon-penalty-shootout",
    title: "Neon Penalty Shootout",
    category: "Arcade",
    featured: true,
    thumbnail: "games/neon-penalty-shootout/favicon.svg",
    url: "games/neon-penalty-shootout/index.html",
    description: "Score neon goals past an agile cyber-goalkeeper using arrow keys, mouse, or touch controls!"
  }
  ,{
    id: "neon-asteroid-blaster",
    title: "Neon Asteroid Blaster",
    category: "Arcade",
    featured: true,
    thumbnail: "games/neon-asteroid-blaster/favicon.svg",
    url: "games/neon-asteroid-blaster/index.html",
    description: "Blast incoming neon asteroids, collect power-ups, and survive using keyboard or touch controls."
  }
  ,{
    id: "speed-math-blitz",
    title: "Speed Math Blitz",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/speed-math-blitz/favicon.svg",
    url: "games/speed-math-blitz/index.html",
    description: "Solve rapid-fire math equations before the timer runs out using keyboard or touch controls."
  }
  ,{
    id: "neon-highway-police-chase",
    title: "Neon Highway Police Chase",
    category: "Car",
    featured: true,
    thumbnail: "games/neon-highway-police-chase/favicon.svg",
    url: "games/neon-highway-police-chase/index.html",
    description: "Evade the neon police cruisers, dodge oncoming cyber-traffic, and collect energy cells to survive the futuristic highway."
  }
  ,{
    id: "reaction-speed-reflex-test",
    title: "Reaction Speed Reflex Test",
    category: "Arcade",
    featured: true,
    thumbnail: "games/reaction-speed-reflex-test/favicon.svg",
    url: "games/reaction-speed-reflex-test/index.html",
    description: "Test your reflexes by clicking or tapping as soon as the screen turns green!"
  }
  ,{
    id: "cyber-ninja-rooftop-runner",
    title: "Cyber Ninja Rooftop Runner",
    category: "Action",
    featured: true,
    thumbnail: "games/cyber-ninja-rooftop-runner/favicon.svg",
    url: "games/cyber-ninja-rooftop-runner/index.html",
    description: "Dash across futuristic neon rooftops, jump gaps, slice drones with your katana, and dodge obstacles using keyboard or touch controls."
  }
  ,{
    id: "retro-paddle-pong",
    title: "Retro Paddle Pong",
    category: "Arcade",
    featured: true,
    thumbnail: "games/retro-paddle-pong/favicon.svg",
    url: "games/retro-paddle-pong/index.html",
    description: "Bounce the neon ball past your opponent in this classic retro arcade duel using W/S or touch controls."
  }
  ,{
    id: "cyber-minesweeper",
    title: "Cyber Minesweeper",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/cyber-minesweeper/favicon.svg",
    url: "games/cyber-minesweeper/index.html",
    description: "Uncover the cyber grid, flag corrupted nodes, and clear the system without triggering the malware."
  }
  ,{
    id: "cyber-zombie-survival-arena",
    title: "Cyber Zombie Survival Arena",
    category: "Action",
    featured: true,
    thumbnail: "games/cyber-zombie-survival-arena/favicon.svg",
    url: "games/cyber-zombie-survival-arena/index.html",
    description: "Survive waves of cyber zombies in a neon arena using WASD/arrows to move, mouse to aim and shoot, and touch controls for mobile."
  }
  ,{
    id: "neon-missile-command",
    title: "Neon Missile Command",
    category: "Arcade",
    featured: true,
    thumbnail: "games/neon-missile-command/favicon.svg",
    url: "games/neon-missile-command/index.html",
    description: "Defend your cities from incoming neon missiles by tapping or clicking to fire interceptor rockets."
  }
  ,{
    id: "cyber-helicopter-cave-flyer",
    title: "Cyber Helicopter Cave Flyer",
    category: "Arcade",
    featured: true,
    thumbnail: "games/cyber-helicopter-cave-flyer/favicon.svg",
    url: "games/cyber-helicopter-cave-flyer/index.html",
    description: "Navigate your cyber chopper through an endless neon cavern by holding tap or space to fly and avoid obstacles."
  }
  ,{
    id: "laser-sword-samurai-slash",
    title: "Laser Sword Samurai Slash",
    category: "Action",
    featured: true,
    thumbnail: "games/laser-sword-samurai-slash/favicon.svg",
    url: "games/laser-sword-samurai-slash/index.html",
    description: "Slash incoming robotic drones with your neon laser katana using mouse, touch, or keyboard controls while dodging hazards!"
  }
  ,{
    id: "meteor-shower-planet-shield",
    title: "Meteor Shower Planet Shield",
    category: "Arcade",
    featured: true,
    thumbnail: "games/meteor-shower-planet-shield/favicon.svg",
    url: "games/meteor-shower-planet-shield/index.html",
    description: "Defend your planet from incoming meteors by rotating your energy shield using arrow keys, A/D, or touch controls."
  }
  ,{
    id: "neon-stack-tower-builder",
    title: "Neon Stack Tower Builder",
    category: "Arcade",
    featured: true,
    thumbnail: "games/neon-stack-tower-builder/favicon.svg",
    url: "games/neon-stack-tower-builder/index.html",
    description: "Stack the swinging neon blocks as high as you can by tapping or pressing space when aligned!"
  }
  ,{
    id: "cyber-knife-hit-target",
    title: "Cyber Knife Hit Target",
    category: "Arcade",
    featured: true,
    thumbnail: "games/cyber-knife-hit-target/favicon.svg",
    url: "games/cyber-knife-hit-target/index.html",
    description: "Throw neon cyber-knives into the rotating digital core without hitting existing blades!"
  }
  ,{
    id: "neon-color-switch-ring",
    title: "Neon Color Switch Ring",
    category: "Arcade",
    featured: true,
    thumbnail: "games/neon-color-switch-ring/favicon.svg",
    url: "games/neon-color-switch-ring/index.html",
    description: "Rotate the glowing neon ring to catch matching falling colored orbs before they hit the center."
  }
  ,{
    id: "orbit-gravity-sling",
    title: "Orbit Gravity Sling",
    category: "Arcade",
    featured: true,
    thumbnail: "games/orbit-gravity-sling/favicon.svg",
    url: "games/orbit-gravity-sling/index.html",
    description: "Slingshot your probe through gravity wells, collect energy nodes, and avoid space debris to reach the outer rim."
  }
  ,{
    id: "cyber-plinko-peg-drop",
    title: "Cyber Plinko Peg Drop",
    category: "Arcade",
    featured: true,
    thumbnail: "games/cyber-plinko-peg-drop/favicon.svg",
    url: "games/cyber-plinko-peg-drop/index.html",
    description: "Drop cybernetic balls through a glowing peg matrix to rack up high scores and trigger bonus multipliers!"
  }
  ,{
    id: "neon-block-fit-grid",
    title: "Neon Block Fit Grid",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/neon-block-fit-grid/favicon.svg",
    url: "games/neon-block-fit-grid/index.html",
    description: "Fit tetrimino-style neon blocks onto the 10x10 grid to clear rows and columns before space runs out."
  }
  ,{
    id: "cyber-battleship-naval-radar",
    title: "Cyber Battleship Naval Radar",
    category: "Action",
    featured: true,
    thumbnail: "games/cyber-battleship-naval-radar/favicon.svg",
    url: "games/cyber-battleship-naval-radar/index.html",
    description: "Scan the digital grid, deploy radar pulses, and destroy enemy cyber warships before your core is breached."
  }
  ,{
    id: "neon-checkers-strategy",
    title: "Neon Checkers Strategy",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/neon-checkers-strategy/favicon.svg",
    url: "games/neon-checkers-strategy/index.html",
    description: "Outsmart the AI in this glowing cyberpunk tactical board game with advanced capture mechanics and sound effects."
  }
  ,{
    id: "lights-out-neon-circuit",
    title: "Lights Out Neon Circuit",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/lights-out-neon-circuit/favicon.svg",
    url: "games/lights-out-neon-circuit/index.html",
    description: "Toggle interconnected neon nodes to extinguish all lights before time runs out. Click or tap nodes to switch their state and adjacent circuits."
  }
  ,{
    id: "hexa-number-me",
    title: "Hexa Number Me",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/hexa-number-me/favicon.svg",
    url: "games/hexa-number-me/index.html",
    description: "Combine matching hexagonal numbers to reach higher sums in this addictive puzzle challenge."
  }
  ,{
    id: "hexa-number-merge",
    title: "Hexa Number Merge",
    category: "Puzzle",
    featured: true,
    thumbnail: "games/hexa-number-merge/favicon.svg",
    url: "games/hexa-number-merge/index.html",
    description: "Merge matching hexagonal numbered tiles on a grid to create higher numbers before running out of space."
  }
  ,{
    id: "neon-cyberbike-tron-trail",
    title: "Neon Cyberbike Tron Trail",
    category: "Arcade",
    featured: true,
    thumbnail: "games/neon-cyberbike-tron-trail/favicon.svg",
    url: "games/neon-cyberbike-tron-trail/index.html",
    description: "Navigate a high-speed cyberbike, lay down lethal neon trails, and outmaneuver the AI opponent using arrow keys or touch controls."
  }
  ,{
    id: "offroad-monster-truck-hill-climb",
    title: "Offroad Monster Truck Hill Climb",
    category: "Car",
    featured: true,
    thumbnail: "games/offroad-monster-truck-hill-climb/favicon.svg",
    url: "games/offroad-monster-truck-hill-climb/index.html",
    description: "Drive a heavy-duty monster truck over treacherous hills, collect fuel canisters, and survive as long as possible using arrow keys or on-screen touch controls."
  }
  ,{
    id: "neon-hovercraft-canyon-race",
    title: "Neon Hovercraft Canyon Race",
    category: "Action",
    featured: true,
    thumbnail: "games/neon-hovercraft-canyon-race/favicon.svg",
    url: "games/neon-hovercraft-canyon-race/index.html",
    description: "Navigate a futuristic neon hovercraft through a hazardous canyon, dodging obstacles and collecting power cells."
  }
  ,{
    id: "space-tunnel-warp-racer",
    title: "Space Tunnel Warp Racer",
    category: "Arcade",
    featured: true,
    thumbnail: "games/space-tunnel-warp-racer/favicon.svg",
    url: "games/space-tunnel-warp-racer/index.html",
    description: "Navigate your warp ship through an endless neon hyperspace tunnel, dodging obstacles and collecting energy cores using arrow keys, A/D, or touch controls."
  }
  ,{
    id: "neon-parking-precision",
    title: "Neon Parking Precision Challenge",
    category: "Car",
    featured: true,
    thumbnail: "games/neon-parking-precision/favicon.svg",
    url: "games/neon-parking-precision/index.html",
    description: "Maneuver your neon vehicle into glowing parking slots using keyboard or touch controls before time runs out!"
  }
  ,{
    id: "2-player-neon-sumo-push",
    title: "2-Player Neon Sumo Push",
    category: "2 Player",
    featured: true,
    thumbnail: "games/2-player-neon-sumo-push/favicon.svg",
    url: "games/2-player-neon-sumo-push/index.html",
    description: "Bump and shove your opponent out of the glowing neon ring in this fast-paced local multiplayer physics sumo battle!"
  }
  ,{
    id: "cyber-table-tennis-rally",
    title: "Cyber Table Tennis Rally",
    category: "Arcade",
    featured: true,
    thumbnail: "games/cyber-table-tennis-rally/favicon.svg",
    url: "games/cyber-table-tennis-rally/index.html",
    description: "Engage in a high-speed cyberpunk table tennis duel against an AI opponent using mouse, keyboard, or touch controls."
  }
  ,{
    id: "neon-archery-wind-shot",
    title: "Neon Archery Wind Shot",
    category: "Arcade",
    featured: true,
    thumbnail: "games/neon-archery-wind-shot/favicon.svg",
    url: "games/neon-archery-wind-shot/index.html",
    description: "Master wind resistance and tension to hit bullseyes in this neon-lit archery challenge."
  }
  ,{
    id: "space-tug-of-war",
    title: "Space Tug of War",
    category: "2 Player",
    featured: true,
    thumbnail: "games/space-tug-of-war/favicon.svg",
    url: "games/space-tug-of-war/index.html",
    description: "Two players mash buttons to pull the central cosmic cargo ship toward their side in zero gravity!"
  }
  ,{
    id: "cyber-golf-mini-putt",
    title: "Cyber Golf Mini Putt",
    category: "Arcade",
    featured: true,
    thumbnail: "games/cyber-golf-mini-putt/favicon.svg",
    url: "games/cyber-golf-mini-putt/index.html",
    description: "Navigate neon-lit futuristic courses, avoid hazards, and sink the ball in the fewest strokes possible using intuitive drag-and-release touch or mouse controls."
  }
];
