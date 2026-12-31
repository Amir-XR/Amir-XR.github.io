/* Projects. w = how strongly a project belongs to each subject, 0 to 1: it sets the size in the grid. all = the size when everything is shown. */
window.CATS = [
  { id: 'ai', label: 'AI' },
  { id: 'cd', label: 'Computational design' },
  { id: 'all', label: 'All' }
];
{
  const site = 'https://www.amirgoli.com/projects/';
  window.PROJECTS = [
    { id: 'solidknowledge', name: 'SolidKnowledge', line: 'A living design memory for twenty years of CAD', url: site + 'solidknowledge', w: { ai: 1, cd: .55, all: .92 } },
    { id: 'phd', name: 'PhD research', line: 'When are old drawings enough to support a decision?', state: 'In progress', url: '', w: { ai: .92, cd: .4, all: 1 } },
    { id: 'had', name: 'HAD', line: 'Designing a home in conversation with an AI', url: site + 'had', w: { ai: .78, cd: .62, all: .74 } },
    { id: 'risia', name: 'Risia', line: 'Human in the loop: AI reads, people decide', url: '', w: { ai: .7, cd: .08, all: .66 } },
    { id: 'gaode', name: 'GaoDe', line: 'Modeling in Rhino with hands, vision and voice', url: site + 'project-2', w: { ai: .4, cd: 1, all: .82 } },
    { id: 'standardscout', name: 'StandardScout', line: 'Answers from building standards, with their sources', url: site + 'standardscout', w: { ai: .46, cd: .05, all: .4 } },
    { id: 'robotism', name: 'ROBOTISM', line: 'A plywood pavilion with parts placed by a robot', url: site + 'project-5#robotism', w: { ai: .06, cd: .88, all: .7 } },
    { id: 'crf', name: 'Responsive facade', line: 'A textile module that opens and closes with light', url: site + 'project-5#crf', w: { ai: .1, cd: .8, all: .54 } },
    { id: 'guide', name: 'Cutting guide', line: 'A guide that helps cut brain tissue evenly', url: '', w: { ai: .04, cd: .7, all: .36 } },
    { id: 'orosi', name: 'OROSI', line: 'A pavilion of colored light that reacts to people', url: site + 'project-4', w: { ai: .12, cd: .5, all: .44 } },
    { id: 'arth', name: 'ARTH', line: 'Turning an old warehouse into a home, in VR', url: site + 'project-1', w: { ai: .14, cd: .66, all: .5 } },
    { id: 'integrity', name: 'INTEGRITY', line: 'A full-scale plywood structure cut by CNC', url: site + 'project-5#integrity', w: { ai: .02, cd: .46, all: .26 } },
    { id: 'besology', name: 'BESOLOGY', line: 'Tall-building structure shaped by wind and gravity', url: site + 'project-3', w: { ai: .03, cd: .32, all: .08 } }
  ];
}
