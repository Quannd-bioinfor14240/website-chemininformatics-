import { Link } from 'react-router-dom';
import { BookOpen, MapPin, Award, CheckCircle2 } from 'lucide-react';

export default function Background() {
  return (
    <div className="page-shell py-2">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-text/60">
        <Link to="/" className="text-electric-blue hover:underline">Home</Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-primary">Project background</span>
      </nav>

      <div className="page-heading">
        <span className="eyebrow">Origin &amp; mission</span>
        <h1>
          Project Background &amp; Mission
        </h1>
        <p>
          Dating back centuries, traditional healers in central Vietnam compiled profound knowledge
          on regional mountaineering panaces. The VGN Laboratory applies standard molecular and AI
          models to validate these natural remedies.
        </p>
      </div>

      {/* Ethnobotany & Classification Map Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Ecological & Botanical Profile */}
        <div className="surface-panel lg:col-span-8 p-6 sm:p-7 space-y-6">
          <h2 className="font-sans text-lg font-bold text-deep-forest border-b border-gray-100 pb-2 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-electric-blue" />
            Ethnobotanical Taxonomical Profile
          </h2>

          <div className="space-y-4 font-sans text-sm text-slate-text/80 leading-relaxed">
            <p>
              <strong>Vietnamese Ginseng</strong> (named botanically as{' '}
              <em>Panax vietnamensis Ha et Grushv.</em>) was originally discovered in 1973 by
              pharmacists in the majestic Ngoc Linh mountain ridge spanning Kontum and Quang Nam
              provinces. This valuable species is indigenous and represents one of the southernmost
              members of the <em>Panax</em> genus on Earth.
            </p>
            <p>
              Physically, the wild plant features thick twisted creeping rhizomes carrying circular
              stem scars resembling small beads. Locally, the Xe Dang minority populations
              traditionally referenced the root as <strong>&quot;Thuoc Giau&quot;</strong> (secret
              remedy herb)—utilizing standard chew methods for strength, fatigue suppression, and
              rapid healing of wound sutures.
            </p>

            <div className="bg-primary/5 p-4 rounded-lg border border-primary/10">
              <h3 className="font-sans text-sm font-bold text-deep-forest mb-1">
                Key Scientific Discovery: Ocotillol-type Abundance
              </h3>
              <p className="font-sans text-xs text-slate-text/80 leading-normal">
                While Chinese or Korean ginseng species (<em>Panax ginseng C.A. Mey.</em>) are
                heavily dominated by dammarane-type ginsenosides (Rb1, Rg1),{' '}
                <em>Panax vietnamensis</em> features an extraordinary abundance of ocotillol-type
                saponins, most noticeably <strong>Majonoside R2</strong>. In mature roots, Majonoside
                R2 can constitute more than 50% of total saponin weight, laying a unique
                neuroprotective pharmacological signature.
              </p>
            </div>
          </div>
        </div>

        {/* Botanical ecosystem sidebar */}
        <div className="lg:col-span-4 space-y-6">
          {/* Geographical Origin Map Profile */}
          <div className="surface-panel p-5 flex flex-col gap-4">
            <h3 className="font-sans text-sm font-bold text-primary flex items-center gap-1.5 pb-2 border-b">
              <MapPin className="h-4.5 w-4.5 text-ginseng-leaf" />
              Geography &amp; Habitat
            </h3>
            <div className="h-32 bg-gray-50 border border-gray-100 rounded-lg flex items-center justify-center text-center p-4">
              <div>
                <span className="text-2xl">🏔️</span>
                <h4 className="font-sans text-xs font-bold text-deep-forest mt-1.5">
                  Ngoc Linh Mt., Vietnam
                </h4>
                <p className="font-sans text-[10px] text-muted-data">Elevation: 1,200m - 2,200m</p>
              </div>
            </div>
            <p className="font-sans text-xs text-slate-text/70 leading-relaxed text-center">
              Requires sub-temperate montane cloud forests. Grown in deep humic mountain floors under
              a dense protective canopy.
            </p>
          </div>

          {/* VGN Lab Targets */}
          <div className="bg-deep-forest text-lab-white p-5 rounded-xl shadow-md space-y-4">
            <h3 className="font-sans text-sm font-bold text-ginseng-leaf flex items-center gap-1.5">
              <Award className="h-4.5 w-4.5 text-ginseng-leaf" />
              Platform Objectives
            </h3>
            <ul className="space-y-3.5 text-xs text-gray-200">
              <li className="flex gap-2 items-start">
                <CheckCircle2 className="h-4 w-4 text-ginseng-leaf shrink-0 mt-0.5" />
                <span>
                  To systematically document and index the genetic profiles and phytochemical
                  properties of Panax vietnamensis.
                </span>
              </li>
              <li className="flex gap-2 items-start">
                <CheckCircle2 className="h-4 w-4 text-ginseng-leaf shrink-0 mt-0.5" />
                <span>
                  To predict molecular bindings and toxicities through pre-trained computational
                  models.
                </span>
              </li>
              <li className="flex gap-2 items-start">
                <CheckCircle2 className="h-4 w-4 text-ginseng-leaf shrink-0 mt-0.5" />
                <span>To supply researchers with frictionless, open, and citations-compliant raw data.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
