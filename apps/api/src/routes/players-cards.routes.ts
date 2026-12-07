import { parse } from 'csv-parse/sync';
import { Router } from 'express';
import multer from 'multer';
import { computeOverallRating } from '@wicket-royale/game-config';
import { createCardSchema, createPlayerSchema } from '@wicket-royale/validation';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { CardModel, CricketPlayerModel, ImportJobModel, type ICard, type ICricketPlayer } from '../models/Cricket.js';
import { AuditLogModel } from '../models/SocialAndOps.js';
import { mapCardDocToDTO } from '../services/card.service.js';
import { AppError, asyncHandler, ok } from '../utils/response.js';

export const playersCardsRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  // Prevent CSV formula injection
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

playersCardsRouter.get(
  '/players',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));
    const search = String(req.query.search ?? '').trim();
    const country = String(req.query.country ?? '').trim().toUpperCase();
    const role = String(req.query.role ?? '').trim().toUpperCase();

    const query: Record<string, unknown> = {
      archived: false,
      countryCode: { $nin: ['PAK', 'BAN'] },
    };
    if (search) {
      query.$or = [
        { fullName: new RegExp(search, 'i') },
        { playerCode: new RegExp(search, 'i') },
        { country: new RegExp(search, 'i') },
      ];
    }
    if (country && country !== 'ALL') query.countryCode = country;
    if (role && role !== 'ALL') query.role = role;

    const [items, total] = await Promise.all([
      CricketPlayerModel.find(query)
        .sort({ playerCode: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CricketPlayerModel.countDocuments(query),
    ]);

    ok(res, items, 'Players retrieved', { page, limit, total, totalPages: Math.ceil(total / limit) });
  })
);

playersCardsRouter.get(
  '/players/:id',
  asyncHandler(async (req, res) => {
    const player = await CricketPlayerModel.findById(req.params.id).lean();
    if (!player) throw new AppError(404, 'PLAYER_NOT_FOUND', 'Cricket player not found');
    ok(res, player);
  })
);

playersCardsRouter.get(
  '/cards',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(120, Math.max(1, Number(req.query.limit ?? 24)));
    const format = String(req.query.format ?? '').trim().toUpperCase();
    const rarity = String(req.query.rarity ?? '').trim().toUpperCase();
    const role = String(req.query.role ?? '').trim().toUpperCase();
    const search = String(req.query.search ?? '').trim().toLowerCase();

    const query: Record<string, unknown> = { published: true, archived: false };
    if (format && format !== 'ALL') query.format = format;
    if (rarity && rarity !== 'ALL') query.rarity = rarity;

    const allCards = await CardModel.find(query)
      .populate<{ playerId: ICricketPlayer }>('playerId')
      .sort({ overallRating: -1, serialCode: 1 })
      .lean();

    let dtos = allCards
      .filter(
        (c) =>
          c.playerId &&
          !c.playerId.archived &&
          c.playerId.countryCode !== 'PAK' &&
          c.playerId.countryCode !== 'BAN'
      )
      .map((c) => mapCardDocToDTO(c as unknown as ICard & { playerId: ICricketPlayer }));

    if (role && role !== 'ALL') {
      dtos = dtos.filter((c) => c.role === role);
    }
    if (search) {
      dtos = dtos.filter(
        (c) =>
          c.playerName.toLowerCase().includes(search) ||
          c.country.toLowerCase().includes(search) ||
          c.countryCode.toLowerCase().includes(search) ||
          c.serialCode.toLowerCase().includes(search)
      );
    }

    const total = dtos.length;
    const paged = dtos.slice((page - 1) * limit, page * limit);
    ok(res, paged, 'Cards retrieved', { page, limit, total, totalPages: Math.ceil(total / limit) });
  })
);

playersCardsRouter.get(
  '/cards/:id',
  asyncHandler(async (req, res) => {
    const card = await CardModel.findById(req.params.id)
      .populate<{ playerId: ICricketPlayer }>('playerId')
      .lean();
    if (!card || !card.playerId) throw new AppError(404, 'CARD_NOT_FOUND', 'Card not found');
    ok(res, mapCardDocToDTO(card as unknown as ICard & { playerId: ICricketPlayer }));
  })
);

// --- ADMIN PLAYER & CARD MANAGEMENT ---

playersCardsRouter.post(
  '/admin/players',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const parsed = createPlayerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid player payload', parsed.error.issues);
    }
    const existing = await CricketPlayerModel.findOne({ playerCode: parsed.data.playerCode });
    if (existing) throw new AppError(409, 'DUPLICATE_PLAYER_CODE', 'Player code already exists');

    const created = await CricketPlayerModel.create(parsed.data);
    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: 'CREATE_PLAYER',
      targetType: 'CricketPlayer',
      targetId: created._id.toString(),
      details: { playerCode: created.playerCode, fullName: created.fullName },
    });

    ok(res, created, 'Cricket player created', undefined, 201);
  })
);

playersCardsRouter.patch(
  '/admin/players/:id',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const updated = await CricketPlayerModel.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!updated) throw new AppError(404, 'PLAYER_NOT_FOUND', 'Player not found');
    ok(res, updated, 'Cricket player updated');
  })
);

playersCardsRouter.post(
  '/admin/cards',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const parsed = createCardSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid card payload', parsed.error.issues);
    }

    const player = await CricketPlayerModel.findById(parsed.data.playerId);
    if (!player) throw new AppError(404, 'PLAYER_NOT_FOUND', 'Referenced player not found');

    const existing = await CardModel.findOne({ serialCode: parsed.data.serialCode });
    if (existing) throw new AppError(409, 'DUPLICATE_SERIAL', 'Card serialCode already exists');

    const overallRating = computeOverallRating(
      parsed.data.stats,
      player.role,
      parsed.data.format
    );

    const card = await CardModel.create({
      ...parsed.data,
      overallRating,
      artworkUrl: parsed.data.artworkUrl || player.imageUrl,
    });

    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: 'CREATE_CARD',
      targetType: 'Card',
      targetId: card._id.toString(),
      details: { serialCode: card.serialCode, rarity: card.rarity, format: card.format },
    });

    ok(res, card, 'Cricket card created', undefined, 201);
  })
);

playersCardsRouter.patch(
  '/admin/cards/:id',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const card = await CardModel.findById(req.params.id);
    if (!card) throw new AppError(404, 'CARD_NOT_FOUND', 'Card not found');

    if (typeof req.body.published === 'boolean') card.published = req.body.published;
    if (typeof req.body.archived === 'boolean') card.archived = req.body.archived;
    if (req.body.rarity) card.rarity = req.body.rarity;
    if (req.body.cardName) card.cardName = req.body.cardName;
    card.version += 1;
    await card.save();

    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: 'UPDATE_CARD',
      targetType: 'Card',
      targetId: card._id.toString(),
      details: { published: card.published, rarity: card.rarity, version: card.version },
    });

    ok(res, card, 'Card updated');
  })
);

playersCardsRouter.get(
  '/admin/import/template',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  (_req, res) => {
    const header =
      'playerCode,fullName,displayName,country,countryCode,role,careerStartYear,format,rarity,matches,runs,highestScore,battingAverage,battingStrikeRate,wickets,bowlingAverage,bowlingEconomy,catches\n';
    const sample =
      'WRP-9001,Aryan Deshmukh,A. Deshmukh,India,IND,BATSMAN,2019,T20I,EPIC,62,2180,104,41.9,144.2,,,,34\n';
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="wicket-royale-import-template.csv"');
    res.send(header + sample);
  }
);

playersCardsRouter.get(
  '/admin/players/export',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (_req, res) => {
    const players = await CricketPlayerModel.find({ archived: false }).lean();
    const lines = [
      'playerCode,fullName,displayName,country,countryCode,role,careerStartYear,active,verificationStatus',
      ...players.map((p) =>
        [
          p.playerCode,
          p.fullName,
          p.displayName,
          p.country,
          p.countryCode,
          p.role,
          p.careerStartYear,
          p.active,
          p.verificationStatus,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="wicket-royale-players.csv"');
    res.send(lines.join('\n'));
  })
);

playersCardsRouter.post(
  '/admin/import/csv',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const csvText = req.file ? req.file.buffer.toString('utf-8') : String(req.body?.csv ?? '');
    if (!csvText.trim()) {
      throw new AppError(400, 'EMPTY_CSV', 'CSV content or file is required');
    }

    let records: Record<string, string>[];
    try {
      records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, string>[];
    } catch (err) {
      throw new AppError(400, 'INVALID_CSV', (err as Error).message);
    }

    let insertedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: { row: number; message: string }[] = [];
    const mode = String(req.body?.mode ?? 'UPSERT').toUpperCase();

    for (let idx = 0; idx < records.length; idx++) {
      const row = records[idx];
      const rowNum = idx + 2;
      try {
        const playerParsed = createPlayerSchema.safeParse({
          playerCode: row.playerCode,
          fullName: row.fullName,
          displayName: row.displayName || row.fullName,
          country: row.country,
          countryCode: row.countryCode,
          role: row.role,
          careerStartYear: Number(row.careerStartYear || 2020),
        });
        if (!playerParsed.success) {
          errors.push({ row: rowNum, message: playerParsed.error.issues[0]?.message ?? 'Invalid player row' });
          continue;
        }

        const existing = await CricketPlayerModel.findOne({ playerCode: playerParsed.data.playerCode });
        let playerDoc = existing;
        if (existing) {
          if (mode === 'SKIP') {
            skippedCount++;
            continue;
          }
          Object.assign(existing, playerParsed.data);
          await existing.save();
          updatedCount++;
        } else {
          playerDoc = await CricketPlayerModel.create(playerParsed.data);
          insertedCount++;
        }

        if (playerDoc && row.format) {
          const numOrNull = (v?: string) => (v && v !== '' && v.toUpperCase() !== 'N/A' ? Number(v) : null);
          const stats = {
            matches: numOrNull(row.matches),
            innings: numOrNull(row.matches),
            notOuts: 0,
            runs: numOrNull(row.runs),
            highestScore: numOrNull(row.highestScore),
            highestScoreNotOut: false,
            battingAverage: numOrNull(row.battingAverage),
            ballsFaced: null,
            battingStrikeRate: numOrNull(row.battingStrikeRate),
            centuries: null,
            halfCenturies: null,
            fours: null,
            sixes: null,
            bowlingInnings: null,
            ballsBowled: null,
            runsConceded: null,
            wickets: numOrNull(row.wickets),
            bestBowling: null,
            bowlingAverage: numOrNull(row.bowlingAverage),
            bowlingEconomy: numOrNull(row.bowlingEconomy),
            bowlingStrikeRate: null,
            fourWicketHauls: null,
            fiveWicketHauls: null,
            tenWicketHauls: null,
            catches: numOrNull(row.catches),
            stumpings: null,
            runOuts: null,
          };
          const format = row.format.toUpperCase() as 'TEST' | 'ODI' | 'T20I';
          const rarity = (row.rarity?.toUpperCase() || 'RARE') as 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
          const serialCode = `#${playerDoc.playerCode}-${format}`;
          await CardModel.updateOne(
            { serialCode },
            {
              $set: {
                playerId: playerDoc._id,
                cardName: playerDoc.fullName,
                edition: format === 'T20I' ? 'T20' : format,
                format,
                rarity,
                overallRating: computeOverallRating(stats, playerDoc.role, format),
                stats,
                published: true,
              },
            },
            { upsert: true }
          );
        }
      } catch (err) {
        errors.push({ row: rowNum, message: (err as Error).message });
      }
    }

    const job = await ImportJobModel.create({
      adminId: req.user!.userId,
      fileName: req.file?.originalname ?? 'inline.csv',
      totalRows: records.length,
      insertedCount,
      updatedCount,
      skippedCount,
      errorCount: errors.length,
      rowErrors: errors,
      status: 'COMPLETED',
    });

    ok(res, job, 'CSV import processed');
  })
);

