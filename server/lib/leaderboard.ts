import { connectDB } from "./mongodb.ts";
import { Attempt } from "../models/Attempt.ts";
import { Exam } from "../models/Exam.ts";
import { User } from "../models/User.ts";

interface Row {
  _id: unknown;
  points: number;
  tests: number;
  average: number;
  correct: number;
  total: number;
  time: number;
}

export async function getLeaderboard(category?: string) {
  await connectDB();
  const filter = category
    ? { exam: { $in: await Exam.find({ category }).distinct("_id") } }
    : {};
  const students = await User.find({ role: "user" }).select("name").lean();
  const names = new Map(students.map((u) => [String(u._id), u.name]));
  const rows = await Attempt.aggregate<Row>([
    { $match: { isRanked: true, ...filter } },
    {
      $group: {
        _id: "$user",
        points: { $sum: "$points" },
        tests: { $sum: 1 },
        average: { $avg: "$percent" },
        correct: { $sum: "$score" },
        total: { $sum: "$total" },
        time: { $sum: "$durationSec" },
      },
    },
    { $sort: { points: -1, average: -1, time: 1, _id: 1 } },
  ]);
  return rows
    .filter((x) => names.has(String(x._id)))
    .map((x, i) => ({
      id: String(x._id),
      place: i + 1,
      name: names.get(String(x._id))!,
      tests: x.tests,
      average: Math.round(x.average),
      accuracy: x.total ? Math.round((x.correct / x.total) * 100) : 0,
      points: x.points,
    }));
}
