import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Facebook, Globe, Instagram, Leaf, Linkedin, Phone } from 'lucide-react';
import { api, resolveImageUrl } from '../../services/api';
import { LeadershipProfile, LeadershipProfileType, LeadershipSocialLinks } from '../../types';

interface LeadershipSectionProps {
  variant?: 'full' | 'spotlight';
  featuredFounder?: LeadershipProfile;
  featuredPartner?: LeadershipProfile;
}

const ROLE_LABELS: Record<LeadershipProfileType, string> = {
  founder: 'Founder',
  'co-founder': 'Co-founder',
  partner: 'Partner',
  'team-member': 'Team Member'
};

const getInitials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'JS';

const SocialLinksRow: React.FC<{ links?: LeadershipSocialLinks }> = ({ links }) => {
  if (!links) return null;
  const items = [
    { href: links.linkedin, label: 'LinkedIn', icon: Linkedin },
    { href: links.instagram, label: 'Instagram', icon: Instagram },
    { href: links.facebook, label: 'Facebook', icon: Facebook },
    { href: links.website, label: 'Website', icon: Globe }
  ].filter((item): item is { href: string; label: string; icon: typeof Linkedin } => Boolean(item.href?.trim()));

  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {items.map(({ href, label, icon: Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD0] bg-[#FAF8F0] text-[#174D35] transition hover:border-[#C5A45B] hover:bg-[#174D35] hover:text-white"
        >
          <Icon className="h-3.5 w-3.5" />
        </a>
      ))}
    </div>
  );
};

export const LeadershipSection: React.FC<LeadershipSectionProps> = ({
  variant = 'full',
  featuredFounder,
  featuredPartner
}) => {
  const [profiles, setProfiles] = useState<LeadershipProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.getLeadershipProfiles()
      .then((data) => {
        if (!active) return;
        setProfiles(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleProfiles = profiles.filter(
    (profile) => !/^sample verification\b/i.test(profile.name.trim())
  );
  const founderProfile = featuredFounder ||
    visibleProfiles.find((p) => p.profileType === 'founder' && p.isFeatured)
    || visibleProfiles.find((p) => p.profileType === 'founder')
    || visibleProfiles.find((p) => p.isFeatured);

  const remainingProfiles = founderProfile
    ? visibleProfiles.filter((p) =>
        p._id !== founderProfile._id
        && p.name.trim().toLowerCase() !== founderProfile.name.trim().toLowerCase()
      )
    : visibleProfiles;
  const partnerProfiles = [
    ...(featuredPartner ? [featuredPartner] : []),
    ...remainingProfiles.filter((profile) =>
      profile.name.trim().toLowerCase() !== featuredPartner?.name.trim().toLowerCase()
    )
  ];

  if (variant === 'spotlight') {
    if (loading || !founderProfile) return null;

    return (
      <section className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-6 xl:px-10" aria-label="Founder Spotlight">
        <div className="relative overflow-hidden rounded-3xl border border-[#C5A45B]/45 bg-white p-6 sm:p-10 shadow-luxury">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-4">
              <div className="mx-auto max-w-[280px] overflow-hidden rounded-2xl border-2 border-[#C5A45B]/40 bg-[#FAF8F0] aspect-[4/5] shadow-sm">
                {founderProfile.image ? (
                  <img
                    src={resolveImageUrl(founderProfile.image)}
                    alt={`${founderProfile.name} — ${founderProfile.designation}`}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#EDF2E2] font-serif text-4xl font-bold text-[#174D35]">
                    {getInitials(founderProfile.name)}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A45B]/50 bg-[#FAF8F0] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#174D35]">
                  <Award className="h-3.5 w-3.5 text-[#C5A45B]" />
                  {ROLE_LABELS[founderProfile.profileType] || 'Leadership'}
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#829B78]">
                  Our Leadership &amp; Partners
                </span>
              </div>

              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#174D35]">
                  {founderProfile.name}
                </h2>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-[#5D7554]">
                  {founderProfile.designation}
                </p>
              </div>

              <p className="text-sm leading-7 text-[#26352C]/85 line-clamp-4">
                {founderProfile.biography}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E5DFD0]">
                <SocialLinksRow links={founderProfile.socialLinks} />
                <Link
                  to="/our-story#leadership"
                  className="inline-flex items-center gap-2 rounded-full bg-[#174D35] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#103D2A]"
                >
                  <span>Meet Our Leadership &amp; Partners</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#C5A45B]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="leadership"
      className="border-t border-[#E5DFD0] bg-[#FAF8F0] py-16 sm:py-20"
      aria-labelledby="leadership-heading"
    >
      <div className="mx-auto max-w-[1440px] space-y-12 px-4 sm:px-6 xl:px-10">
        {/* Section Heading */}
        <header className="mx-auto max-w-2xl space-y-3 text-center">
          <div className="mx-auto flex max-w-xs items-center justify-center gap-3">
            <span className="h-px flex-1 bg-[#D8D1BE]" />
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C5A45B]/50 bg-white text-[#174D35]">
              <Leaf className="h-4 w-4 text-[#829B78]" />
            </span>
            <span className="h-px flex-1 bg-[#D8D1BE]" />
          </div>
          <h2 id="leadership-heading" className="font-serif text-3xl sm:text-4xl font-bold text-[#174D35]">
            Our Leadership &amp; Partners
          </h2>
          <p className="text-sm sm:text-base text-[#4E5F54]">
            The people and partnerships behind Jeevan Shaili Ayurveda.
          </p>
        </header>

        {loading ? (
          <div className="mx-auto max-w-4xl h-64 rounded-3xl border border-[#E5DFD0] bg-white animate-pulse" />
        ) : profiles.length === 0 && !founderProfile ? (
          <div className="mx-auto max-w-2xl rounded-2xl border border-[#E5DFD0] bg-white px-6 py-10 text-center">
            <p className="text-sm text-[#4E5F54]">
              Leadership and partner profiles are being updated and will be published here soon.
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Featured Founder Editorial Profile */}
            {founderProfile && (
              <article className="relative overflow-hidden rounded-3xl border border-[#C5A45B]/45 bg-white shadow-luxury">
                {/* Subtle botanical background decoration */}
                <svg
                  className="pointer-events-none absolute -right-10 -bottom-10 h-56 w-56 text-[#829B78]/10"
                  viewBox="0 0 220 220"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M210 202C146 184 104 138 92 72C156 90 198 136 210 202Z" fill="currentColor" />
                </svg>

                <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
                  <div className="lg:col-span-5">
                    <div className="mx-auto max-w-[360px] rounded-2xl border-2 border-[#C5A45B]/45 bg-[#FAF8F0] p-2.5 shadow-sm">
                      <div className="aspect-[4/5] overflow-hidden rounded-xl bg-[#EDF2E2]">
                        {founderProfile.image ? (
                          <img
                            src={resolveImageUrl(founderProfile.image)}
                            alt={`${founderProfile.name} — ${founderProfile.designation}`}
                            className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-serif text-5xl font-bold text-[#174D35]">
                            {getInitials(founderProfile.name)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-5">
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A45B]/55 bg-[#FAF8F0] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#174D35]">
                      <Award className="h-3.5 w-3.5 text-[#C5A45B]" />
                      <span>{ROLE_LABELS[founderProfile.profileType] || 'Founder'}</span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-serif text-2xl sm:text-4xl font-bold text-[#174D35]">
                        {founderProfile.name}
                      </h3>
                      <p className="text-sm sm:text-base font-semibold text-[#5D7554]">
                        {founderProfile.designation}
                      </p>
                    </div>

                    <p className="text-sm sm:text-base leading-7 text-[#26352C]/90 whitespace-pre-line">
                      {founderProfile.biography}
                    </p>

                    <SocialLinksRow links={founderProfile.socialLinks} />
                  </div>
                </div>
              </article>
            )}

            {/* Partners & Team Members Responsive Grid */}
            {partnerProfiles.length > 0 && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {partnerProfiles.map((member) => (
                  <article
                    key={member._id}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E5DFD0] bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#829B78] hover:shadow-luxury"
                  >
                    <div className="relative h-80 w-full shrink-0 overflow-hidden bg-[#FAF8F0]">
                      {member.image ? (
                        <img
                          src={resolveImageUrl(member.image)}
                          alt={`${member.name} — ${member.designation}`}
                          className="h-full w-full object-cover object-[center_25%] transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#EDF2E2] font-serif text-4xl font-bold text-[#174D35]">
                          {getInitials(member.name)}
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full border border-[#C5A45B]/50 bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#174D35] shadow-sm">
                        {ROLE_LABELS[member.profileType] || member.profileType}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                      <div className="space-y-2">
                        <div>
                          <h3 className="font-serif text-xl font-bold text-[#174D35]">
                            {member.name}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-[#5D7554]">
                            {member.designation}
                          </p>
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed text-[#4E5F54]">
                          {member.biography}
                        </p>
                        {member.phone && (
                          <a
                            href={`tel:${member.phone}`}
                            className="inline-flex items-center gap-2 text-xs font-semibold text-[#174D35] hover:text-[#5D7554]"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {member.phone}
                          </a>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E5DFD0]/70 empty:hidden">
                        <SocialLinksRow links={member.socialLinks} />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
