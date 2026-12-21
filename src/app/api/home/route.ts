import defaults from "../../sections.json";
import { NextResponse } from 'next/server';
import { fetchWorkbook, getSheetRows } from '@/lib/sheet';

export const dynamic = 'force-dynamic';

const text = (value: unknown) => String(value ?? '').trim();

function calculateAge(birthday: string): string {
  const dob = new Date(`${birthday}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return '';

  const today = new Date();
  let age = today.getUTCFullYear() - dob.getUTCFullYear();
  const birthdayPassed =
    today.getUTCMonth() > dob.getUTCMonth() ||
    (today.getUTCMonth() === dob.getUTCMonth() && today.getUTCDate() >= dob.getUTCDate());

  if (!birthdayPassed) age -= 1;
  return age >= 0 ? String(age) : '';
}

export async function GET() {
  try {
    // The old homepage downloaded this same workbook eleven separate times.
    // Read it once, then return one stable homepage payload.
    const workbook = await fetchWorkbook();

    const sponsors = getSheetRows<Record<string, unknown>>(workbook, 'Sponsors')
        .map((row) => ({
          name: text(row.Name),
          imageUrl: text(row.Image_Url),
          status: text(row.Status).toLowerCase(),
          description: text(row.Description),
        }))
        .filter((item) => item.imageUrl && item.status === 'current');
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Colombo' }).format(new Date());
    const schedule = getSheetRows(workbook, 'Partner Spotlight')
      .map((row) => ({
        date: text(row.Date), name: text(row.Partner), caption: text(row.Caption), website: text(row.Website),
      }))
      .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.date <= today)
      .sort((a, b) => b.date.localeCompare(a.date));
    const eligibleSponsors = new Map(sponsors.filter((partner) => partner.name).map((partner) => [partner.name.toLowerCase(), partner]));
    const spotlightRotation: { name: string; logo: string; caption: string; website: string }[] = [];
    for (const entry of schedule) {
      const key = entry.name.toLowerCase();
      const sponsor = eligibleSponsors.get(key);
      if (!sponsor) continue;
      try {
        const website = new URL(entry.website);
        if (website.protocol !== 'https:' || website.username || website.password) continue;
        spotlightRotation.push({ name: sponsor.name, logo: sponsor.imageUrl, caption: entry.caption || sponsor.description, website: website.href });
        eligibleSponsors.delete(key);
      } catch {
        // An invalid schedule link does not exclude an active sponsor.
      }
    }
    const spotlight = spotlightRotation[0] ?? null;
    for (const sponsor of eligibleSponsors.values()) {
      spotlightRotation.push({ name: sponsor.name, logo: sponsor.imageUrl, caption: sponsor.description, website: '' });
    }

    const bioRow = getSheetRows<Record<string, unknown>>(workbook, 'Bio')[0] ?? {};
    const birthday = text(bioRow.Birthday);

    const tournamentRows = getSheetRows<Record<string, unknown>>(workbook, 'UpcomingTournaments');
    const biographyRows = getSheetRows<Record<string, unknown>>(workbook, 'Biograpahy');
    const contactRow = getSheetRows<Record<string, unknown>>(workbook, 'Contact')[0] ?? {};

    const coaches: { name: string; profile: string[]; biography: string; imageUrl: string }[] = [];
    for (const row of getSheetRows<Record<string, unknown>>(workbook, 'Coach&Club')) {
      const name = text(row.Name);
      const profilePoint = text(row.Profile);
      if (name) {
        coaches.push({
          name,
          profile: profilePoint ? [profilePoint] : [],
          biography: text(row.Biography),
          imageUrl: text(row['Image Url']),
        });
      } else if (profilePoint && coaches.length > 0) {
        coaches[coaches.length - 1].profile.push(profilePoint);
      }
    }

    const settings = {...defaults};
    const valid = (item: Record<string,unknown>, sample: Record<string,string>) =>
      Object.keys(sample).every(k => typeof item?.[k] === 'string' && (!k.endsWith('URL') || /^(https:\/\/[^/\s]+|\/[a-zA-Z0-9_-])/.test(String(item[k]))));
    for (const row of getSheetRows(workbook,'WebsiteSections')) {
      try {
        const value = JSON.parse(String(row.Value));
        if(row.Section === 'Holiday' && valid(value,defaults.Holiday)) settings.Holiday=value;
        if(row.Section === 'Introduction' && valid(value,defaults.Introduction)) settings.Introduction=value;
        if(row.Section === 'Recognition' && valid(value,defaults.Recognition)) settings.Recognition=value;
        if(row.Section === 'Podiums' && Array.isArray(value) && value.every(v=>valid(v,defaults.Podiums[0]))) settings.Podiums=value;
        if(row.Section === 'Recommendations' && Array.isArray(value) && value.every(v=>valid(v,defaults.Recommendations[0]))) settings.Recommendations=value;
      } catch { /* Keep the last readable version. */ }
    }
    return NextResponse.json({
      settings,
      bio: {
        name: text(bioRow.Name),
        worldRank: text(bioRow['World Rank']),
        age: calculateAge(birthday),
        description: text(bioRow.Description),
        profileImage: text(bioRow['Profile Image']),
      },
      sponsors,
      spotlight,
      spotlightRotation,
      rankings: getSheetRows<Record<string, unknown>>(workbook, 'Rankings')
        .map((row) => ({ date: text(row.date), ranking: Number(row.ranking) }))
        .filter((item) => item.date && Number.isFinite(item.ranking))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
      tournaments: tournamentRows
        .map((row) => ({
          name: text(row.Name),
          venue: text(row.Venue),
          tournamentSize: text(row['Tournament Size']),
          startDate: text(row['Start Date']),
          endDate: text(row['End Date']),
          category: text(row['Tournament Category']),
          status: text(row.Status),
          drawDetails: text(row['Draw Details']),
          logos: ['/tournament-psa.jpeg'],
        }))
        .filter((item) => item.name && item.status.toLowerCase() === 'upcoming'),
      additionalTopFiveFinishes: tournamentRows
        .filter((row) => text(row.Status).toLowerCase() === 'completed' && /^(4(?:th)?|5(?:th)?)$/i.test(text(row['Finished Position'])))
        .map((row) => ({
          name: text(row.Name),
          venue: text(row.Venue),
          date: text(row['End Date']) || text(row['Start Date']),
          position: Number.parseInt(text(row['Finished Position']), 10),
        }))
        .filter((item) => item.name)
        .sort((a, b) => b.date.localeCompare(a.date)),
      coaches,
      contact: {
        locations: text(contactRow.Locations),
        email: text(contactRow.email),
        phoneNumbers: text(contactRow['phone numbers']).split(',').map((phone) => phone.trim()).filter(Boolean),
      },
      careerAchievements: getSheetRows<Record<string, unknown>>(workbook, 'CareerAchievements')
        .map((row) => ({
          title: text(row.Title),
          heading: text(row.heading),
          description: text(row.description),
          footer: text(row.footer),
        }))
        .filter((item) => item.title || item.heading),
      timelineData: getSheetRows<Record<string, unknown>>(workbook, 'CareerHighlights')
        .map((row) => ({
          year: text(row.year),
          title: text(row.title),
          description: text(row.description),
          tag: text(row.tag),
          icon: text(row.icon),
        }))
        .filter((item) => item.year && item.title),
      competencyPoints: getSheetRows<Record<string, unknown>>(workbook, 'CompetencyBlueprint')
        .map((row) => text(row.blueprints))
        .filter(Boolean),
      trainingHistory: getSheetRows<Record<string, unknown>>(workbook, 'TrainingHistory')
        .map((row) => ({
          title: text(row.title),
          heading: text(row.heading),
          description: text(row.description),
        }))
        .filter((item) => item.title || item.heading),
      testimonials: getSheetRows<Record<string, unknown>>(workbook, 'Testimonials')
        .map((row) => ({
          name: text(row.Name),
          quote: text(row.Quote),
          credentials: text(row.Credentials),
          relationship: text(row.Relationship),
          imageUrl: text(row.Image_Url),
          sortOrder: Number(row.Sort_Order) || 999,
          featured: text(row.Featured).toLowerCase() === 'true',
          active: text(row.Active).toLowerCase() !== 'false',
        }))
        .filter((item) => item.name && item.quote && item.active)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      biography: {
        description: biographyRows.map((row) => text(row.description)).find(Boolean) ?? '',
        highlights: biographyRows
          .map((row) => ({
            title: text(row.Title),
            heading: text(row.Heading),
            description: text(row.Description),
          }))
          .filter((item) => item.title || item.heading),
      },
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch homepage data' }, { status: 502 });
  }
}
