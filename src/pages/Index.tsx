import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Bus, MapPin, Clock, CreditCard, Shield, ArrowRight, Users } from "lucide-react";
import { motion } from "framer-motion";

const routeData = [
  { name: "Kabale ↔ Rubanda", duration: "45 min", fare: "5,000 UGX" },
  { name: "Kabale ↔ Rukiga", duration: "1 hr", fare: "7,000 UGX" },
  { name: "Kabale ↔ Kisoro", duration: "2 hrs", fare: "15,000 UGX" },
  { name: "Kabale ↔ Kampala", duration: "6 hrs", fare: "50,000 UGX" },
];

const features = [
  { icon: MapPin, title: "Route Planning", desc: "Defined pickup & drop-off points across 4 major routes" },
  { icon: Clock, title: "Real-time Tracking", desc: "Track your bus live and get delay alerts" },
  { icon: CreditCard, title: "Easy Booking", desc: "Pay via Mobile Money, card or cash" },
  { icon: Shield, title: "Safe Travel", desc: "Qualified drivers with emergency support" },
];

const Index = () => {
  const { user, role } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between h-16 px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center">
              <Bus className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-display font-bold text-foreground">Kabale University Transport Booking System</span>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Button variant="ghost" asChild>
                  <Link to={role === "admin" ? "/admin" : "/dashboard"}>Dashboard</Link>
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button asChild>
                  <Link to="/register">Get Started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="gradient-hero absolute inset-0 opacity-10" />
        <div className="container mx-auto px-4 py-20 md:py-32 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Bus className="w-4 h-4" />
              Kabale University Official Transport
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground leading-tight">
              Safe & Reliable
              <br />
              <span className="text-primary">Campus Transport</span>
            </h1>
            <p className="text-lg text-muted-foreground mt-6 max-w-lg">
              Book your drive across Kabale, Rubanda, Rukiga, Kisoro and all the way to Kampala.
              Affordable fares with student discounts.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              {!user ? (
                <>
                  <Button size="lg" asChild className="text-base">
                    <Link to="/register">
                      Create Account <ArrowRight className="ml-2 w-4 h-4" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild className="text-base">
                    <Link to="/login">Sign In</Link>
                  </Button>
                </>
              ) : (
                <Button size="lg" asChild className="text-base">
                  <Link to={role === "admin" ? "/admin" : "/dashboard"}>
                    Go to Dashboard <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Routes Preview */}
      <section className="container mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-3xl font-display font-bold text-foreground mb-2">Our Routes</h2>
          <p className="text-muted-foreground mb-8">Serving the Kigezi region and beyond</p>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {routeData.map((route, i) => (
            <motion.div
              key={route.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="bg-card rounded-xl p-5 shadow-card border border-border hover:shadow-elevated transition-shadow"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-display font-semibold text-foreground">{route.name}</h3>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {route.duration}
                </span>
                <span className="font-medium text-primary">{route.fare}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-muted/50 py-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl font-display font-bold text-foreground mb-2">Why Kabale University Transport?</h2>
            <p className="text-muted-foreground mb-8">Designed for the Kabale University community</p>
          </motion.div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-card rounded-xl p-6 shadow-card border border-border"
              >
                <div className="w-12 h-12 rounded-lg gradient-primary flex items-center justify-center mb-4">
                  <f.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="font-display font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Bus className="w-5 h-5 text-primary" />
            <span className="font-display font-semibold text-foreground">Kabale University Transport</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2026 Kabale University Transport System. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
