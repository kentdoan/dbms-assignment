import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import neo4j, { Driver, Session, QueryResult } from 'neo4j-driver';

@Injectable()
export class Neo4jService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(Neo4jService.name);
  private driver: Driver;

  constructor(private readonly configService: ConfigService) {
    const uri = this.configService.get<string>('NEO4J_URI', 'bolt://localhost:7687');
    const user = this.configService.get<string>('NEO4J_USER', 'neo4j');
    const password = this.configService.get<string>('NEO4J_PASSWORD', 'password123');

    this.driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  }

  async onModuleInit() {
    try {
      await this.driver.verifyConnectivity();
      this.logger.log('Neo4j Driver connected successfully via Bolt.');
    } catch (error) {
      this.logger.warn(`Could not connect to Neo4j immediately: ${(error as Error).message}`);
    }
  }

  async onModuleDestroy() {
    await this.driver.close();
    this.logger.log('Neo4j Driver disconnected.');
  }

  getDriver(): Driver {
    return this.driver;
  }

  getSession(database?: string): Session {
    return this.driver.session({ database });
  }

  /**
   * Run a read transaction
   */
  async read<T = any>(
    cypher: string,
    params: Record<string, any> = {},
    database?: string,
  ): Promise<T[]> {
    const session = this.getSession(database);
    try {
      const result: QueryResult = await session.executeRead((tx) =>
        tx.run(cypher, params),
      );
      return result.records.map((record) => record.toObject() as T);
    } finally {
      await session.close();
    }
  }

  /**
   * Run a write transaction
   */
  async write<T = any>(
    cypher: string,
    params: Record<string, any> = {},
    database?: string,
  ): Promise<T[]> {
    const session = this.getSession(database);
    try {
      const result: QueryResult = await session.executeWrite((tx) =>
        tx.run(cypher, params),
      );
      return result.records.map((record) => record.toObject() as T);
    } finally {
      await session.close();
    }
  }
}
