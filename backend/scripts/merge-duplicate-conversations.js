/**
 * One-time migration: merge duplicate conversations for the same member-pair.
 *
 * Strategy:
 *   1. Group all Conversation docs by their sorted members[] key.
 *   2. For each group with > 1 doc: keep the OLDEST (_id / createdAt), 
 *      re-point all messages from the duplicate(s) to the keeper's _id,
 *      update the keeper's lastMessage/lastMessageId to reflect the newest
 *      message across all merged docs, then delete the duplicates.
 *   3. Dry-run by default — pass --run to actually commit changes.
 */

const dns = require('dns');
dns.setServers(['8.8.8.8','1.1.1.1']);

require('dotenv').config();
const mongoose = require('mongoose');
const Conversation = require('../models/conversationModel');
const Message = require('../models/messageModel');

const DRY_RUN = !process.argv.includes('--run');

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');
  if (DRY_RUN) console.log('🔍 DRY RUN — pass --run to commit changes\n');

  const all = await Conversation.find({}).lean();
  console.log(`Total conversations: ${all.length}`);

  // Group by sorted members key
  const groups = {};
  all.forEach(conv => {
    const key = (conv.members || []).slice().sort().join('|');
    if (!groups[key]) groups[key] = [];
    groups[key].push(conv);
  });

  const dupeGroups = Object.entries(groups).filter(([, convs]) => convs.length > 1);
  console.log(`Pairs with duplicates: ${dupeGroups.length}\n`);

  if (dupeGroups.length === 0) {
    console.log('✅ No duplicates found. Nothing to do.');
    await mongoose.disconnect();
    return;
  }

  for (const [key, convs] of dupeGroups) {
    // Sort oldest first by createdAt (or _id as tiebreaker)
    convs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const keeper = convs[0];
    const dupes  = convs.slice(1);

    console.log(`Pair: ${key}`);
    console.log(`  ✅ KEEP   : ${keeper._id} (created ${keeper.createdAt})`);
    dupes.forEach(d => console.log(`  ❌ MERGE  : ${d._id} (created ${d.createdAt})`));

    // Count messages
    const keeperMsgs = await Message.find({ conversationId: keeper._id.toString() }).lean();
    let dupeIds = dupes.map(d => d._id.toString());
    const dupeMsgs = await Message.find({ conversationId: { $in: dupeIds } }).lean();
    console.log(`  Messages in keeper: ${keeperMsgs.length}, in dupes: ${dupeMsgs.length}`);

    if (!DRY_RUN) {
      // Re-point dupe messages to keeper
      if (dupeMsgs.length > 0) {
        await Message.updateMany(
          { conversationId: { $in: dupeIds } },
          { $set: { conversationId: keeper._id.toString() } }
        );
        console.log(`  ✅ Re-pointed ${dupeMsgs.length} messages to keeper`);
      }

      // Recalculate last message for the keeper after merge
      const allMsgs = await Message.find({ conversationId: keeper._id.toString() })
        .sort({ createdAt: -1 })
        .limit(1)
        .lean();
      if (allMsgs.length > 0) {
        await Conversation.findByIdAndUpdate(keeper._id, {
          lastMessage: allMsgs[0].text,
          lastMessageId: allMsgs[0]._id.toString(),
        });
        console.log(`  ✅ Updated keeper lastMessage to: "${allMsgs[0].text}"`);
      }

      // Delete duplicate conversations
      await Conversation.deleteMany({ _id: { $in: dupes.map(d => d._id) } });
      console.log(`  ✅ Deleted ${dupes.length} duplicate conversation(s)`);
    }
    console.log('');
  }

  if (DRY_RUN) {
    console.log('\n⚠️  DRY RUN complete — no changes made. Re-run with --run to apply.');
  } else {
    console.log('\n✅ Migration complete.');
  }

  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
