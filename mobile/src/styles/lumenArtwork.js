export const splashArt = require('../../assets/lumen/splash.png');
export const welcomeArt = require('../../assets/lumen/welcome.png');
export const authArt = require('../../assets/lumen/login.png');
export const forgotPasswordArt = require('../../assets/lumen/recovery.png');
export const registerArt = require('../../assets/lumen/register.png');
export const pendingArt = require('../../assets/lumen/approval.png');
export const spotlightArt = authArt;

export const courseCoverFallbacks = [
  require('../../assets/lumen/programming.png'),
  require('../../assets/lumen/networks.png'),
  require('../../assets/lumen/mathematics.png'),
];

export function courseCoverSource(course, index = 0) {
  if (course?.thumbnail?.url) return { uri: course.thumbnail.url };
  const code = course?.code?.toUpperCase();
  if (code === 'IT1010') return courseCoverFallbacks[0];
  if (code === 'IT2030') return courseCoverFallbacks[1];
  if (code === 'MA1010') return courseCoverFallbacks[2];
  const key = course?._id || code;
  const seed = key ? Array.from(String(key)).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0) : Math.abs(index);
  return courseCoverFallbacks[seed % courseCoverFallbacks.length];
}
