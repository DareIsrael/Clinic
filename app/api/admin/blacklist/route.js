import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/utils/db';
import Blacklist from '@/models/Blacklist';
import { sanitizeSearchInput } from '@/utils/sanitize';

const NO_STORE = { 'Cache-Control': 'no-store' };

const json = (body, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

const getUserIdFromSession = (session) =>
  session?.user?.id || session?.user?._id || session?.user?.userId;

// Only authenticated admin/doctor accounts may manage the blacklist
async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return { error: json({ success: false, message: 'Authentication required' }, 401) };
  }
  if (!['admin', 'doctor'].includes(session.user?.role)) {
    return { error: json({ success: false, message: 'Admin or Doctor access required' }, 403) };
  }
  return { session };
}

const toText = (value) => (typeof value === 'string' ? value.trim() : '');

// GET: List blacklist entries (search + status filter)
export async function GET(request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const search = sanitizeSearchInput(searchParams.get('search') || '', 100);
    const status = searchParams.get('status') || 'all';

    const query = {};
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;

    if (search) {
      const digits = search.replace(/\D/g, '');
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { reason: { $regex: search, $options: 'i' } },
      ];
      if (digits.length >= 3) query.$or.push({ normalizedPhone: { $regex: digits } });
    }

    const [entries, total, active] = await Promise.all([
      Blacklist.find(query)
        .sort({ createdAt: -1 })
        .limit(500)
        .populate('createdBy', 'firstName lastName')
        .populate('updatedBy', 'firstName lastName')
        .lean(),
      Blacklist.countDocuments({}),
      Blacklist.countDocuments({ isActive: true }),
    ]);

    return json({
      success: true,
      entries,
      counts: { total, active, inactive: total - active },
    });
  } catch (err) {
    console.error('Error fetching blacklist:', err);
    return json({ success: false, message: 'Failed to fetch blacklist entries' }, 500);
  }
}

// POST: Create a blacklist entry
export async function POST(request) {
  try {
    const { session, error } = await requireAdmin();
    if (error) return error;

    await dbConnect();

    const body = await request.json();
    const entryData = {
      fullName: toText(body.fullName),
      phone: toText(body.phone),
      email: toText(body.email),
      reason: toText(body.reason),
      isActive: body.isActive === undefined ? true : Boolean(body.isActive),
    };

    if (!entryData.fullName && !entryData.phone && !entryData.email) {
      return json({ success: false, message: 'Provide at least a full name, phone number or email address' }, 400);
    }
    if (!entryData.reason) {
      return json({ success: false, message: 'An internal reason is required' }, 400);
    }

    if (entryData.isActive && (await Blacklist.findActiveDuplicate(entryData))) {
      return json({ success: false, message: 'An active blacklist entry already exists for this phone number or email address' }, 409);
    }

    const userId = getUserIdFromSession(session);
    const entry = await Blacklist.create({ ...entryData, createdBy: userId, updatedBy: userId });

    return json({ success: true, message: 'Blacklist entry added', entry }, 201);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const message = Object.values(err.errors)[0]?.message || 'Invalid blacklist entry';
      return json({ success: false, message }, 400);
    }
    console.error('Error creating blacklist entry:', err);
    return json({ success: false, message: 'Failed to create blacklist entry' }, 500);
  }
}
