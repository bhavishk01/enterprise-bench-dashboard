import React, { useState, useEffect, useCallback } from 'react';

function App() {
  const [projects, setProjects] = useState([]);
  const [bench, setBench] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [team, setTeam] = useState([]);
  const [newProjectName, setNewProjectName] = useState('');

  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpRole, setNewEmpRole] = useState('');
  const [newEmpSkills, setNewEmpSkills] = useState('');

  const fetchProjects = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/projects');
      setProjects(await res.json());
    } catch (err) { console.error("Failed to fetch projects", err); }
  };

  const fetchBench = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/bench');
      setBench(await res.json());
    } catch (err) { console.error("Failed to fetch bench", err); }
  };

  const fetchTeam = useCallback(async (projectId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/projects/${projectId}/team`);
      setTeam(await res.json());
    } catch (err) { console.error("Failed to fetch team", err); }
  }, []);

  useEffect(() => {
    fetchProjects();
    fetchBench();
  }, []);

  useEffect(() => {
    if (selectedProject) fetchTeam(selectedProject.id);
  }, [selectedProject, fetchTeam]);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return; 
    const newId = 'proj_' + Date.now(); 
    try {
      const response = await fetch('http://localhost:5000/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: newId, name: newProjectName.trim() })
      });
      if (response.ok) {
        setNewProjectName('');
        await fetchProjects(); 
      }
    } catch (err) { console.error("Error saving project:", err); }
  };

  const handleDeleteProject = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/projects/${id}`, { method: 'DELETE' });
      if (selectedProject?.id === id) {
        setSelectedProject(null);
        setTeam([]);
      }
      await fetchProjects();
      await fetchBench(); 
    } catch (err) { console.error("Failed to delete", err); }
  };

  const handleAssign = async (employeeId) => {
    if (!selectedProject) return alert("Select a project from the top left first!");
    try {
      await fetch(`http://localhost:5000/api/projects/${selectedProject.id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId })
      });
      await fetchTeam(selectedProject.id);
      await fetchBench();
    } catch (err) { console.error("Failed to assign", err); }
  };

  const handleRemoveFromProject = async (employeeId) => {
    try {
      await fetch(`http://localhost:5000/api/projects/${selectedProject.id}/remove`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId })
      });
      await fetchTeam(selectedProject.id);
      await fetchBench();
    } catch (err) { console.error("Failed to remove", err); }
  };

  const handleHireEmployee = async (e) => {
    e.preventDefault();
    if (!newEmpName.trim() || !newEmpRole.trim()) return;
    
    const newId = 'emp_' + Date.now();
    const skillsArray = newEmpSkills.split(',').map(s => s.trim()).filter(s => s !== '');

    try {
      const response = await fetch('http://localhost:5000/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: newId, name: newEmpName.trim(), role: newEmpRole.trim(), skills: skillsArray })
      });
      if (response.ok) {
        setNewEmpName('');
        setNewEmpRole('');
        setNewEmpSkills('');
        await fetchBench(); // New employees start on the bench
      }
    } catch (err) { console.error("Failed to hire employee", err); }
  };

  const handleFireEmployee = async (id, name) => {
    const confirmed = window.confirm(`CRITICAL ACTION: Are you sure you want to completely remove ${name} from the company database?`);
    if (!confirmed) return;

    try {
      await fetch(`http://localhost:5000/api/employees/${id}`, { method: 'DELETE' });
      await fetchBench();
      if (selectedProject) await fetchTeam(selectedProject.id); // Refresh team in case they were fired while active
    } catch (err) { console.error("Failed to fire employee", err); }
  };

  return (
    <div className="bg-[#131313] text-[#e2e2e2] overflow-x-hidden min-h-screen font-[Inter]">
      
      {/* TopNavBar */}
      <header className="fixed top-0 w-full z-50 bg-[#1b1b1b]/60 backdrop-blur-xl h-20 px-6 md:px-12 flex justify-between items-center border-b border-[#353535]">
        <div className="flex items-center gap-8">
          <span className="text-2xl font-black tracking-tighter text-white uppercase font-[Manrope]">EMPLOYEE MANAGEMENT DASHBOARD</span>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-white font-[Manrope]">Admin Dashboard</p>
            <p className="text-[10px] text-[#919191] uppercase tracking-widest">Neo4j Powered</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-28 pb-12 px-6 md:px-12 lg:px-24 min-h-screen">
        
        {/* Row 1: Projects & Selection */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          
          {/* Left: Active Projects */}
          <section className="lg:col-span-7 bg-[#1b1b1b] rounded-xl p-8 shadow-2xl border border-[#353535]">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-3xl font-extrabold text-white font-[Manrope]">Active Projects</h2>
                <p className="text-sm text-[#919191] tracking-wide uppercase mt-1">Allocation Oversight</p>
              </div>
              <div className="text-right">
                <span className="text-4xl font-black text-white/10 font-[Manrope] leading-none">
                  {projects.length < 10 ? `0${projects.length}` : projects.length}
                </span>
              </div>
            </div>

            <form onSubmit={handleCreateProject} className="flex gap-4 mb-10">
              <div className="flex-1 relative group">
                <input 
                  type="text" 
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full bg-[#1f1f1f] border-none py-4 px-6 rounded-md text-white focus:ring-1 focus:ring-white/20 placeholder:text-[#919191] text-sm transition-all" 
                  placeholder="Enter new project name..." 
                />
              </div>
              <button type="submit" className="bg-white text-black px-8 py-4 rounded-md font-bold text-xs uppercase tracking-widest hover:bg-gray-200 transition-all active:scale-95 whitespace-nowrap">
                Create Project
              </button>
            </form>

            <div className="space-y-4">
              {projects.map(project => (
                <div key={project.id} className={`flex items-center justify-between p-6 rounded-lg transition-all duration-300 border ${selectedProject?.id === project.id ? 'bg-[#353535] border-white/20' : 'bg-[#1f1f1f] border-transparent hover:bg-[#2a2a2a]'}`}>
                  <div className="flex items-center gap-6 cursor-pointer" onClick={() => setSelectedProject(project)}>
                    <div className={`w-1.5 h-12 rounded-full ${selectedProject?.id === project.id ? 'bg-white' : 'bg-[#474747]'}`}></div>
                    <div>
                      <h3 className="text-white font-bold text-lg font-[Manrope]">{project.name}</h3>
                      <p className="text-[10px] text-[#919191] uppercase tracking-widest mt-0.5">ID: {project.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setSelectedProject(project)} className="px-4 py-2 text-xs font-bold text-white border border-[#474747] hover:bg-white/5 transition-colors uppercase tracking-tighter rounded">
                      {selectedProject?.id === project.id ? 'Viewing' : 'View Team'}
                    </button>
                    <button onClick={() => handleDeleteProject(project.id)} className="p-2 text-[#919191] hover:text-[#ffb4ab] transition-colors">
                       DROP
                    </button>
                  </div>
                </div>
              ))}
              {projects.length === 0 && <p className="text-[#919191] italic">No active projects. Create one above.</p>}
            </div>
          </section>

          {/* Right: Project Team */}
          <section className="lg:col-span-5 bg-[#1b1b1b] rounded-xl p-8 border border-[#353535]">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-white font-[Manrope]">Project Team</h2>
              <p className="text-sm font-black text-white/40 font-[Manrope] uppercase tracking-tighter mt-1">
                {selectedProject ? selectedProject.name : "No Project Selected"}
              </p>
            </div>

            <div className="space-y-6">
              {!selectedProject ? (
                <div className="py-12 border-2 border-dashed border-[#474747] rounded-xl flex flex-col items-center justify-center text-[#919191]">
                  <p className="text-sm font-bold uppercase tracking-widest text-center">Select a project<br/>to view its team</p>
                </div>
              ) : team.length === 0 ? (
                <div className="py-12 border-2 border-dashed border-[#474747] rounded-xl flex flex-col items-center justify-center text-[#919191]">
                  <p className="text-[10px] uppercase tracking-widest">Team is currently empty.</p>
                  <p className="text-[10px] uppercase tracking-widest mt-2">Assign talent from the bench below.</p>
                </div>
              ) : (
                team.map(member => (
                  <div key={member.id} className="flex items-center justify-between group bg-[#1f1f1f] p-4 rounded-lg border border-[#353535] relative overflow-hidden">
                    <div className="flex items-center gap-4">
                      <img src={`https://ui-avatars.com/api/?background=random&color=fff&name=${member.name}`} alt="avatar" className="w-10 h-10 rounded-full" />
                      <div>
                        <h4 className="text-white font-bold text-sm">{member.name}</h4>
                        <p className="text-[11px] text-[#919191] uppercase">{member.role}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleRemoveFromProject(member.id)} className="text-[10px] font-bold text-[#919191] uppercase tracking-widest hover:text-white transition-colors bg-[#353535] px-2 py-1 rounded">
                        Bench
                      </button>
                      <button onClick={() => handleFireEmployee(member.id, member.name)} title="Remove from Company" className="text-[10px] font-bold text-[#ffb4ab] uppercase tracking-widest hover:bg-[#ffb4ab] hover:text-black transition-colors border border-[#ffb4ab]/30 px-2 py-1 rounded">
                        Fire
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Row 2: Available on Bench & Onboarding */}
        <section className="bg-[#0e0e0e] rounded-xl p-10 relative overflow-hidden border border-[#353535]">
          
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-12 relative z-10 gap-8 border-b border-[#353535] pb-8">
            <div>
              <h2 className="text-4xl font-extrabold text-white font-[Manrope]">Company Bench</h2>
              <p className="text-sm text-[#919191] tracking-widest uppercase mt-2">Unallocated Talent Pool</p>
            </div>

            {/* NEW EMPLOYEE ONBOARDING FORM */}
            <form onSubmit={handleHireEmployee} className="flex flex-wrap gap-3 bg-[#1b1b1b] p-5 rounded-lg border border-[#353535] items-end w-full xl:w-auto">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#919191] block mb-1">New Hire Name</label>
                <input required value={newEmpName} onChange={(e) => setNewEmpName(e.target.value)} className="bg-[#131313] text-sm text-white px-3 py-2 rounded border border-[#353535] w-full sm:w-36 focus:border-white focus:outline-none transition-colors" placeholder="e.g. Jane Doe" />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#919191] block mb-1">Role</label>
                <input required value={newEmpRole} onChange={(e) => setNewEmpRole(e.target.value)} className="bg-[#131313] text-sm text-white px-3 py-2 rounded border border-[#353535] w-full sm:w-36 focus:border-white focus:outline-none transition-colors" placeholder="e.g. Data Engineer" />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#919191] block mb-1">Skills (Comma sep)</label>
                <input value={newEmpSkills} onChange={(e) => setNewEmpSkills(e.target.value)} className="bg-[#131313] text-sm text-white px-3 py-2 rounded border border-[#353535] w-full sm:w-48 focus:border-white focus:outline-none transition-colors" placeholder="Python, SQL, Neo4j" />
              </div>
              <button type="submit" className="bg-[#353535] text-white text-xs font-bold uppercase tracking-widest px-6 py-2.5 rounded hover:bg-white hover:text-black transition-colors h-[38px] w-full sm:w-auto mt-2 sm:mt-0">
                Onboard Talent
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {bench.length === 0 ? (
              <p className="text-[#919191] col-span-4 italic">The bench is empty. Hire new talent above or drop an active project.</p>
            ) : (
              bench.map(talent => (
                <div key={talent.id} className="bg-[#1b1b1b] p-6 rounded-lg border border-[#353535] hover:border-white/20 transition-all duration-500 flex flex-col h-full group relative">
                  
                  {/* Fire Button (Hidden until hover) */}
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleFireEmployee(talent.id, talent.name)} title="Remove from Company" className="text-[#919191] hover:text-[#ffb4ab] bg-[#131313] p-1.5 rounded-full border border-[#353535]">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>

                  <div className="flex items-start justify-between mb-6">
                    <img src={`https://ui-avatars.com/api/?background=random&color=fff&name=${talent.name}`} alt="avatar" className="w-12 h-12 rounded-lg" />
                    <div className="bg-[#353535] px-3 py-1 rounded text-[10px] font-bold text-white uppercase tracking-tighter mt-1 mr-8">Available</div>
                  </div>
                  
                  <h3 className="text-white font-bold text-lg font-[Manrope]">{talent.name}</h3>
                  <p className="text-sm font-bold text-white/50 mb-4">{talent.role}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-8">
                    {talent.skills && talent.skills.length > 0 ? talent.skills.map((skill, idx) => (
                      <span key={idx} className="text-[9px] font-bold uppercase tracking-widest bg-[#353535] text-[#c6c6c6] px-2 py-1 rounded-sm">
                        {skill}
                      </span>
                    )) : <span className="text-[9px] text-[#919191] italic">No skills listed</span>}
                  </div>

                  <button 
                    onClick={() => handleAssign(talent.id)}
                    disabled={!selectedProject}
                    className={`mt-auto w-full py-3 rounded text-[10px] font-bold uppercase tracking-widest transition-all ${selectedProject ? 'bg-transparent border border-[#474747] text-white hover:bg-white hover:text-black cursor-pointer' : 'bg-transparent border border-[#353535] text-[#474747] cursor-not-allowed'}`}
                  >
                    {selectedProject ? 'Assign to Selected Project' : 'Select a Project First'}
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

      </main>
    </div>
  );
}

export default App;