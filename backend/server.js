require('dotenv').config();
const express = require('express');
const cors = require('cors');
const neo4j = require('neo4j-driver');

const app = express();
app.use(cors());
app.use(express.json());

const URI = process.env.NEO4J_URI;
const USERNAME = process.env.NEO4J_USER;
const PASSWORD = process.env.NEO4J_PASSWORD;

const driver = neo4j.driver(URI, neo4j.auth.basic(USERNAME, PASSWORD));

app.get('/api/projects', async (req, res) => {
    const session = driver.session();
    try {
        const result = await session.run('MATCH (p:Project) RETURN p.id AS id, p.name AS name');
        const projects = result.records.map(r => ({ id: r.get('id'), name: r.get('name') }));
        res.json(projects);
    } catch (error) {
        console.error("Error fetching projects:", error);
        res.status(500).json({ error: "Failed to fetch projects" });
    } finally { await session.close(); }
});

app.post('/api/projects', async (req, res) => {
    const { id, name } = req.body;
    const session = driver.session();
    try {
        await session.run('CREATE (p:Project {id: $id, name: $name})', { id, name });
        res.json({ success: true });
    } catch (error) {
        console.error("Error creating project:", error);
        res.status(500).json({ error: "Failed to create project" });
    } finally { await session.close(); }
});

app.delete('/api/projects/:id', async (req, res) => {
    const session = driver.session();
    try {
        await session.run('MATCH (p:Project {id: $id}) DETACH DELETE p', { id: req.params.id });
        res.json({ success: true });
    } catch (error) {
        console.error("Error deleting project:", error);
        res.status(500).json({ error: "Failed to delete project" });
    } finally { await session.close(); }
});

app.get('/api/projects/:id/team', async (req, res) => {
    const session = driver.session();
    try {
        const result = await session.run(
            'MATCH (e:Employee)-[:WORKS_ON]->(p:Project {id: $id}) RETURN e.id AS id, e.name AS name, e.role AS role',
            { id: req.params.id }
        );
        const team = result.records.map(r => ({ id: r.get('id'), name: r.get('name'), role: r.get('role') }));
        res.json(team);
    } catch (error) {
        console.error("Error fetching team:", error);
        res.status(500).json({ error: "Failed to fetch team" });
    } finally { await session.close(); }
});

app.get('/api/bench', async (req, res) => {
    const session = driver.session();
    try {
        const result = await session.run(`
            MATCH (e:Employee)
            WHERE NOT (e)-[:WORKS_ON]->(:Project)
            OPTIONAL MATCH (e)-[:HAS_SKILL]->(s:Skill)
            RETURN e.id AS id, e.name AS name, e.role AS role, collect(s.name) AS skills
        `);
        const bench = result.records.map(r => ({
            id: r.get('id'), name: r.get('name'), role: r.get('role'), skills: r.get('skills')
        }));
        res.json(bench);
    } catch (error) {
        console.error("Error fetching bench:", error);
        res.status(500).json({ error: "Failed to fetch bench" });
    } finally { await session.close(); }
});

app.post('/api/projects/:projectId/assign', async (req, res) => {
    const { employeeId } = req.body;
    const session = driver.session();
    try {
        await session.run(
            'MATCH (e:Employee {id: $empId}), (p:Project {id: $projId}) MERGE (e)-[:WORKS_ON]->(p)',
            { empId: employeeId, projId: req.params.projectId }
        );
        res.json({ success: true });
    } catch (error) {
        console.error("Error assigning employee:", error);
        res.status(500).json({ error: "Failed to assign employee" });
    } finally { await session.close(); }
});

app.post('/api/projects/:projectId/remove', async (req, res) => {
    const { employeeId } = req.body;
    const session = driver.session();
    try {
        await session.run(
            'MATCH (e:Employee {id: $empId})-[r:WORKS_ON]->(p:Project {id: $projId}) DELETE r',
            { empId: employeeId, projId: req.params.projectId }
        );
        res.json({ success: true });
    } catch (error) {
        console.error("Error removing employee:", error);
        res.status(500).json({ error: "Failed to remove employee" });
    } finally { await session.close(); }
});

app.post('/api/employees', async (req, res) => {
    const { id, name, role, skills } = req.body;
    const session = driver.session();
    try {
        await session.run('CREATE (e:Employee {id: $id, name: $name, role: $role})', { id, name, role });
        if (skills && skills.length > 0) {
            await session.run(`
                MATCH (e:Employee {id: $id})
                UNWIND $skills AS skillName
                MERGE (s:Skill {name: skillName})
                MERGE (e)-[:HAS_SKILL]->(s)
            `, { id, skills });
        }
        console.log(`Hired new employee: ${name}`);
        res.json({ success: true });
    } catch (error) {
        console.error("Error hiring employee:", error);
        res.status(500).json({ error: "Failed to hire employee" });
    } finally { await session.close(); }
});

app.delete('/api/employees/:id', async (req, res) => {
    const session = driver.session();
    try {
        await session.run('MATCH (e:Employee {id: $id}) DETACH DELETE e', { id: req.params.id });
        console.log(`Fired employee ID: ${req.params.id}`);
        res.json({ success: true });
    } catch (error) {
        console.error("Error deleting employee:", error);
        res.status(500).json({ error: "Failed to delete employee" });
    } finally { await session.close(); }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));