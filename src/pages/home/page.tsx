import { motion } from 'framer-motion';
import GuestLayout from '../../components/feature/GuestLayout';

const HomePage = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1] as const
      }
    }
  };

  return (
    <GuestLayout>
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/hero-bg.jpg"
            alt="Villanueva Aerial View"
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-ocean/70 via-ocean/60 to-ocean/70"></div>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 max-w-7xl mx-auto px-6 text-center w-full"
        >
          <motion.h1
            variants={itemVariants}
            className="font-serif font-bold text-white text-6xl md:text-7xl mb-6 leading-tight"
          >
            Villanueva Waterworks System
          </motion.h1>
          <motion.p
            variants={itemVariants}
            className="text-white/90 text-2xl mb-10 max-w-3xl mx-auto"
          >
            Reliable Water Service Management for Our Community
          </motion.p>
        </motion.div>
      </section>
    </GuestLayout>
  );
};

export default HomePage;
