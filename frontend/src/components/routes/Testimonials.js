// components/Testimonials.js
import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";

const testimonials = [
  {
    id: 1,
    name: "Sarah Johnson",
    role: "Fashion Blogger",
    avatar: "/images/avatar1.jpg",
    text: "Absolutely love the quality and style. Fast shipping and great customer service!",
    rating: 5,
  },
  {
    id: 2,
    name: "Michael Chen",
    role: "Tech Enthusiast",
    avatar: "/images/avatar2.jpg",
    text: "Best deals on electronics I've found anywhere. Will definitely shop again.",
    rating: 5,
  },
  {
    id: 3,
    name: "Emily Rodriguez",
    role: "Home Decor Lover",
    avatar: "/images/avatar3.jpg",
    text: "The home essentials transformed my space. Highly recommend!",
    rating: 5,
  },
];

const Testimonials = () => {
  return (
    <section className="max-w-7xl mx-auto px-5 py-16 md:py-20">
      <div className="text-center mb-12">
        <span className="text-xs uppercase tracking-wider text-indigo-500 font-semibold">
          Testimonials
        </span>
        <h2 className="text-4xl md:text-5xl font-black text-gray-900 mt-2">
          What Our Customers Say
        </h2>
        <p className="text-gray-500 mt-3 max-w-md mx-auto">
          Real reviews from real shoppers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {testimonials.map((t, idx) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            viewport={{ once: true }}
            className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 hover:shadow-xl transition"
          >
            <div className="flex items-center gap-1 mb-4">
              {[...Array(t.rating)].map((_, i) => (
                <svg
                  key={i}
                  className="w-5 h-5 text-yellow-400 fill-current"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <p className="text-gray-700 italic">
              &ldquo;{t.text}&rdquo;
            </p>
            <div className="flex items-center gap-3 mt-5">
              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-gray-200">
                <Image
                  src={t.avatar}
                  alt={t.name}
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <p className="font-bold text-gray-900">{t.name}</p>
                <p className="text-sm text-gray-500">{t.role}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default Testimonials;