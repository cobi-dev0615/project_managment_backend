import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// ========== TYPES ROUTES ==========
app.get('/api/types', async (req, res) => {
  try {
    const types = await prisma.type.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(types);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/types', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    const type = await prisma.type.create({
      data: { name }
    });
    res.json(type);
  } catch (error) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Type already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.put('/api/types/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    const type = await prisma.type.update({
      where: { id: parseInt(id) },
      data: { name }
    });
    res.json(type);
  } catch (error) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Type not found' });
    } else if (error.code === 'P2002') {
      res.status(400).json({ error: 'Type name already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.delete('/api/types/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.type.delete({
      where: { id: parseInt(id) }
    });
    res.json({ message: 'Type deleted successfully' });
  } catch (error) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Type not found' });
    } else if (error.code === 'P2003') {
      res.status(400).json({ error: 'Cannot delete type with associated projects' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

// ========== DIVISIONS ROUTES ==========
app.get('/api/divisions', async (req, res) => {
  try {
    const divisions = await prisma.division.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(divisions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/divisions', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    const division = await prisma.division.create({
      data: { name }
    });
    res.json(division);
  } catch (error) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Division already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.put('/api/divisions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    const division = await prisma.division.update({
      where: { id: parseInt(id) },
      data: { name }
    });
    res.json(division);
  } catch (error) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Division not found' });
    } else if (error.code === 'P2002') {
      res.status(400).json({ error: 'Division name already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.delete('/api/divisions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.division.delete({
      where: { id: parseInt(id) }
    });
    res.json({ message: 'Division deleted successfully' });
  } catch (error) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Division not found' });
    } else if (error.code === 'P2003') {
      res.status(400).json({ error: 'Cannot delete division with associated projects' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

// ========== PROJECTS ROUTES ==========
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        type: true,
        division: true
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const project = await prisma.project.findUnique({
      where: { id: parseInt(id) },
      include: {
        type: true,
        division: true
      }
    });
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const { typeId, divisionId, urls, shortDescription, description, feature } = req.body;
    
    // Validate required fields: typeId and divisionId
    if (!typeId || !divisionId) {
      return res.status(400).json({ error: 'Type and Division are required' });
    }

    // Validate URLs format if provided
    const urlArray = Array.isArray(urls) ? urls : (urls ? [urls] : []);
    const validUrls = [];
    for (const url of urlArray) {
      if (url && url.trim() !== '') {
        try {
          new URL(url.trim());
          validUrls.push(url.trim());
        } catch (error) {
          return res.status(400).json({ error: `Invalid URL format: ${url}` });
        }
      }
    }

    const project = await prisma.project.create({
      data: {
        typeId: parseInt(typeId),
        divisionId: parseInt(divisionId),
        urls: validUrls,
        shortDescription: shortDescription || null,
        description: description || null,
        feature: feature || null
      },
      include: {
        type: true,
        division: true
      }
    });
    res.json(project);
  } catch (error) {
    if (error.code === 'P2003') {
      res.status(400).json({ error: 'Invalid type or division ID' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.put('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { typeId, divisionId, urls, shortDescription, description, feature } = req.body;
    
    // Validate required fields: typeId and divisionId
    if (!typeId || !divisionId) {
      return res.status(400).json({ error: 'Type and Division are required' });
    }

    // Validate URLs format if provided
    const urlArray = Array.isArray(urls) ? urls : (urls ? [urls] : []);
    const validUrls = [];
    for (const url of urlArray) {
      if (url && url.trim() !== '') {
        try {
          new URL(url.trim());
          validUrls.push(url.trim());
        } catch (error) {
          return res.status(400).json({ error: `Invalid URL format: ${url}` });
        }
      }
    }

    const project = await prisma.project.update({
      where: { id: parseInt(id) },
      data: {
        typeId: parseInt(typeId),
        divisionId: parseInt(divisionId),
        urls: validUrls,
        shortDescription: shortDescription || null,
        description: description || null,
        feature: feature || null
      },
      include: {
        type: true,
        division: true
      }
    });
    res.json(project);
  } catch (error) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Project not found' });
    } else if (error.code === 'P2003') {
      res.status(400).json({ error: 'Invalid type or division ID' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.project.delete({
      where: { id: parseInt(id) }
    });
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Project not found' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
