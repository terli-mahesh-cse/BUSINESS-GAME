import { Room } from '../types/game';
import mongoose from 'mongoose';
import { Client } from 'pg';

export interface IDatabaseService {
  getRoom(roomId: string): Promise<Room | null>;
  saveRoom(room: Room): Promise<void>;
  deleteRoom(roomId: string): Promise<void>;
}

// In-Memory implementation (Default for local development)
class MemoryDatabaseService implements IDatabaseService {
  private rooms = new Map<string, Room>();

  async getRoom(roomId: string): Promise<Room | null> {
    const room = this.rooms.get(roomId.toUpperCase());
    return room ? JSON.parse(JSON.stringify(room)) : null; // Return deep copy to prevent direct state mutation
  }

  async saveRoom(room: Room): Promise<void> {
    this.rooms.set(room.id.toUpperCase(), JSON.parse(JSON.stringify(room)));
  }

  async deleteRoom(roomId: string): Promise<void> {
    this.rooms.delete(roomId.toUpperCase());
  }
}

// MongoDB Implementation schema and driver
let mongooseModel: any = null;
class MongoDatabaseService implements IDatabaseService {
  constructor() {
    if (!mongooseModel) {
      const roomSchema = new mongoose.Schema({
        id: { type: String, required: true, unique: true },
        hostId: { type: String, required: true },
        players: { type: Array, required: true },
        state: { type: Object, default: null },
      });
      mongooseModel = mongoose.models.Room || mongoose.model('Room', roomSchema);
    }
  }

  async getRoom(roomId: string): Promise<Room | null> {
    const doc = await mongooseModel.findOne({ id: roomId.toUpperCase() }).lean();
    if (!doc) return null;
    return doc as unknown as Room;
  }

  async saveRoom(room: Room): Promise<void> {
    await mongooseModel.updateOne(
      { id: room.id.toUpperCase() },
      { $set: room },
      { upsert: true }
    );
  }

  async deleteRoom(roomId: string): Promise<void> {
    await mongooseModel.deleteOne({ id: roomId.toUpperCase() });
  }
}

// PostgreSQL Implementation driver
class PostgresDatabaseService implements IDatabaseService {
  private client: Client;
  private connected = false;

  constructor(connectionString: string) {
    this.client = new Client({ connectionString });
  }

  private async connect() {
    if (!this.connected) {
      await this.client.connect();
      // Ensure tables exist
      await this.client.query(`
        CREATE TABLE IF NOT EXISTS rooms (
          id VARCHAR(10) PRIMARY KEY,
          host_id VARCHAR(50) NOT NULL,
          players JSONB NOT NULL,
          state JSONB
        )
      `);
      this.connected = true;
    }
  }

  async getRoom(roomId: string): Promise<Room | null> {
    await this.connect();
    const res = await this.client.query('SELECT * FROM rooms WHERE id = $1', [roomId.toUpperCase()]);
    if (res.rows.length === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      hostId: row.host_id,
      players: row.players,
      state: row.state,
    };
  }

  async saveRoom(room: Room): Promise<void> {
    await this.connect();
    await this.client.query(
      `INSERT INTO rooms (id, host_id, players, state)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE
       SET host_id = EXCLUDED.host_id, players = EXCLUDED.players, state = EXCLUDED.state`,
      [room.id.toUpperCase(), room.hostId, JSON.stringify(room.players), room.state ? JSON.stringify(room.state) : null]
    );
  }

  async deleteRoom(roomId: string): Promise<void> {
    await this.connect();
    await this.client.query('DELETE FROM rooms WHERE id = $1', [roomId.toUpperCase()]);
  }
}

// Choose database service based on available environment variables
export function getDatabaseService(): IDatabaseService {
  const mongoUri = process.env.MONGO_URI;
  const pgUri = process.env.DATABASE_URL;

  if (mongoUri) {
    console.log('DB: Using MongoDB persistence.');
    mongoose.connect(mongoUri).catch((err) => {
      console.error('Failed to connect to MongoDB, falling back to memory database:', err.message);
    });
    return new MongoDatabaseService();
  }

  if (pgUri) {
    console.log('DB: Using PostgreSQL persistence.');
    return new PostgresDatabaseService(pgUri);
  }

  console.log('DB: No database URL specified. Defaulting to In-Memory DB.');
  return new MemoryDatabaseService();
}
