// GIF gerakan dari ExerciseDB V1 (https://oss.exercisedb.dev), lisensi non-komersial dengan atribusi.
// "mirip": gerakan di ExerciseDB tidak persis sama, dipakai sebagai gambaran.
// Gerakan tanpa entri memakai figur abu-abu sampai GIF-nya dibeli atau direkam (docs/06 Animasi Gerakan.md).

const G = (id: string, mirip = false) => ({ url: `https://static.exercisedb.dev/media/${id}.gif`, mirip });

export const GIF: Record<string, { url: string; mirip: boolean }> = {
  "Crossbody mountain climber": G("9c6T1YX"),
  "Mountain climber": G("RJgzwny"),
  Burpee: G("dK9394r"),
  "Double hop burpee": G("dK9394r", true),
  "Jumping jack": G("1g5bPpA"),
  "Jumping lunge": G("PM1PZjg"),
  "Skater jump": G("zfNHMN9"),
  "Bicycle crunch": G("1ZFqTDN"),
  Bicycle: G("1ZFqTDN"),
  "Plank shoulder tap": G("yRpV5TC"),
  "Lateral + curtsy lunge (sisi 1)": G("gUjqdei", true),
  "Lateral + curtsy lunge (sisi 2)": G("gUjqdei", true),
  "Push-up + mountain climber": G("I4hDWkc", true),
  "Push-up toe tap": G("I4hDWkc", true),
  "In-and-out squat": G("LIlE5Tn", true),
  "Snowboard jump squat": G("LIlE5Tn", true),
  "Squat + side hop": G("LIlE5Tn", true),
  "V-up + straight-leg crunch": G("mbkgB44", true),
};
