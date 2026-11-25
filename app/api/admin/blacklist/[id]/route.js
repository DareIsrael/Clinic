import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/utils/db';
import Blacklist from '@/models/Blacklist';

const NO_STORE = { 'Cache-Control': 'no-store' };

const json = (body, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

const getUserIdFromSession = (session) =>
  session?.user?.id || session?.user?._id || session?.user?.userId;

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

// Only these fields can be edited
const EDITABLE_TEXT_FIELDS = ['fullName', 'phone', 'email', 'reason'];

// PUT: Edit, deactivate or reactivate a blacklist entry
export async function PUT(request, { params }) {
  try {
    const { session, error } = await requireAdmin();
    if (error) return error;

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return json({ success: false, message: 'Blacklist entry not found' }, 404);
    }

    await dbConnect();

    const entry = await Blacklist.findById(id);
    if (!entry) {
      return json({ success: false, message: 'Blacklist entry not found' }, 404);
    }

    const body = await request.json();
    for (const field of EDITABLE_TEXT_FIELDS) {
      if (body[field] !== undefined) {
        entry[field] = typeof body[field] === 'string' ? body[field].trim() : '';
      }
    }
    if (body.isActive !== undefined) entry.isActive = Boolean(body.isActive);

    if (!entry.reason) {
      return json({ success: false, message: 'An internal reason is required' }, 400);
    }

    if (entry.isActive && (await Blacklist.findActiveDuplicate(entry, entry._id))) {
      return json({ success: false, message: 'Another active blacklist entry already exists for this phone number or email address' }, 409);
    }

    entry.updatedBy = getUserIdFromSession(session);
    await entry.save(); // runs validation and re-derives normalised fields

    await entry.populate([
      { path: 'createdBy', select: 'firstName lastName' },
      { path: 'updatedBy', select: 'firstName lastName' },
    ]);

    return json({ success: true, message: 'Blacklist entry updated', entry });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const message = Object.values(err.errors)[0]?.message || 'Invalid blacklist entry';
      return json({ success: false, message }, 400);
    }
    console.error('Error updating blacklist entry:', err);
    return json({ success: false, message: 'Failed to update blacklist entry' }, 500);
  }
}

// DELETE: Permanently remove a blacklist entry
export async function DELETE(request, { params }) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return json({ success: false, message: 'Blacklist entry not found' }, 404);
    }

    await dbConnect();

    const entry = await Blacklist.findByIdAndDelete(id);
    if (!entry) {
      return json({ success: false, message: 'Blacklist entry not found' }, 404);
    }

    return json({ success: true, message: 'Blacklist entry deleted' });
  } catch (err) {
    console.error('Error deleting blacklist entry:', err);
    return json({ success: false, message: 'Failed to delete blacklist entry' }, 500);
  }
}
